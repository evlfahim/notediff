import esbuild from "esbuild";

const prod = process.argv.includes("--prod");

await esbuild.build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/view"],
  format: "cjs",
  target: "es2022",
  platform: "browser",
  sourcemap: !prod,
  minify: prod,
  outfile: "main.js",
});
