export interface CreateOptions {
  dir: string;
  preset: string;
  install: boolean;
}

const DEFAULT_DIR = "my-openblog";
const DEFAULT_PRESET = "vercel-geist";

export function parseArgs(argv: string[]): CreateOptions {
  let dir: string | undefined;
  let preset = DEFAULT_PRESET;
  let install = true;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    const flag = arg.split("=", 1)[0];
    if (flag === "--dir" || flag === "--preset") {
      const value = arg === flag ? argv[++i] : arg.slice(flag.length + 1);
      if (!value?.trim() || value.startsWith("-")) throw new Error("Missing value for " + flag);
      if (flag === "--dir") {
        if (dir !== undefined) throw new Error("Provide only one project directory");
        dir = value;
      } else {
        preset = value;
      }
      continue;
    }

    if (arg === "--no-install") {
      install = false;
      continue;
    }

    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }

    if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    }

    if (!arg.trim() || dir !== undefined) throw new Error("Provide only one project directory");
    dir = arg;
  }

  return {
    dir: dir ?? DEFAULT_DIR,
    preset,
    install,
  };
}

function printHelp(): void {
  console.log(`Usage: create-openblog [project-name] [options]

  create-openblog integrate [host-directory]   Print a read-only integration plan

Options:
  --dir <name>       Project folder name (default: arg or "${DEFAULT_DIR}")
  --preset <preset>  Theme preset (default: ${DEFAULT_PRESET})
  -v, --version      Print the CLI release version
  --no-install       Skip npm install
  -h, --help         Show this help
`);
}
