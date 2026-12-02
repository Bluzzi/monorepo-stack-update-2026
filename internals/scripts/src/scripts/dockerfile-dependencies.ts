import type { Script } from "#src/utils/script";
import { checkbox } from "@inquirer/prompts";
import { execSync } from "node:child_process";
import { join, normalize, sep } from "node:path";
import { z } from "zod";

const serviceSchema = z.object({ name: z.string(), path: z.string() });
type Service = z.infer<typeof serviceSchema>;

type Dep = { path: string; dependencies?: Record<string, Dep>; devDependencies?: Record<string, Dep> };

const depSchema: z.ZodType<Dep> = z.object({
  path: z.string(),
  dependencies: z.lazy(() => z.record(z.string(), depSchema)).optional(),
  devDependencies: z.lazy(() => z.record(z.string(), depSchema)).optional(),
});

const treeSchema = z.array(z.object({
  path: z.string(),
  dependencies: z.record(z.string(), depSchema).optional(),
  devDependencies: z.record(z.string(), depSchema).optional(),
}));

export default {
  description: "Generate Dockerfile COPY instructions for a service's workspace dependencies",
  execute: async () => {
    const pnpm = (args: string) => execSync(`pnpm ${args}`, { encoding: "utf8" }).trim();

    // Fetch all core services (depth 0 = names and paths only):
    const services = z.array(serviceSchema).parse(
      JSON.parse(pnpm("list --filter=@core-service/* --filter=@core-package/database --only-projects --depth 0 --json")),
    );

    // Prompt the user to select services:
    const selected: Service[] = await checkbox({
      message: "Select services",
      choices: services.map((s) => ({ name: s.name, value: s })),
    });

    if (selected.length === 0) return;

    // Resolve the monorepo root path:
    const rootPrefix = normalize(join(
      pnpm(`--workspace-root exec node -e "process.stdout.write(process.cwd())"`),
      sep,
    ));

    // Collect all workspace paths from a dependency tree (recursive):
    const collectPaths = (node: Dep, acc = new Set<string>()): Set<string> => {
      acc.add(node.path);
      for (const dep of Object.values(node.dependencies ?? {})) collectPaths(dep, acc);
      for (const dep of Object.values(node.devDependencies ?? {})) collectPaths(dep, acc);
      return acc;
    };

    // Print COPY instructions for each selected service:
    for (const service of selected) {
      // Resolve the full transitive dependency tree for this service:
      const tree = treeSchema.parse(
        JSON.parse(pnpm(`list --filter=${service.name} --only-projects --depth Infinity --json`)),
      );

      // Collect all dep paths, excluding the service itself:
      const allPaths = new Set<string>();
      for (const node of tree) collectPaths(node, allPaths);
      allPaths.delete(service.path);

      // Format and output COPY instructions:
      const relativePaths = [...allPaths]
        .map((p) => p.replaceAll(rootPrefix, "").replaceAll(sep, "/"))
        .sort();
      const maxLength = Math.max(...relativePaths.map((p) => p.length));

      const hr = "-".repeat(process.stdout.columns);
      console.log(`\n${hr}\n${service.name}\n${hr}`);

      for (const p of relativePaths) {
        console.log(`COPY ./${p}/package.json ${" ".repeat(maxLength - p.length)}./${p}/`);
      }
    }
  },
} satisfies Script;
