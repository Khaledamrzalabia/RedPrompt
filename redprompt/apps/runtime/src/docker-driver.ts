import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface ContainerSpec {
  name: string;
  image: string;
  networks: string[];
  /** DNS aliases on the first (lab) network, so services reach each other by name (e.g. http://app:8080). */
  aliases?: string[];
  env: Record<string, string>;
  cpu: number | string;
  memory: string;
  readOnly: boolean;
  noNewPrivileges: boolean;
  capDropAll: boolean;
  user?: string;
  runtime?: string;
  pidsLimit?: number;
  labels?: Record<string, string>;
  tmpfs?: string[];
}

export interface NetworkSpec {
  name: string;
  internal: boolean;
}

export interface DockerDriver {
  createNetwork(spec: NetworkSpec): Promise<void>;
  removeNetwork(name: string): Promise<void>;
  runContainer(spec: ContainerSpec): Promise<void>;
  removeContainer(name: string): Promise<void>;
  /** Runs a command inside a running container; resolves true on exit code 0. Optional (test fakes skip it). */
  exec?(name: string, cmd: string[]): Promise<boolean>;
  /** Names of existing containers or networks that start with prefix (running or not). Optional. */
  listNames?(kind: "container" | "network", prefix: string): Promise<string[]>;
  /** Freezes / thaws a container's processes (docker pause): no CPU while paused, memory and state kept. */
  pauseContainer?(name: string): Promise<void>;
  unpauseContainer?(name: string): Promise<void>;
}

export class CliDockerDriver implements DockerDriver {
  async createNetwork(spec: NetworkSpec): Promise<void> {
    const args = ["network", "create"];
    if (spec.internal) args.push("--internal");
    args.push(spec.name);
    await execFileAsync("docker", args);
  }

  async removeNetwork(name: string): Promise<void> {
    await execFileAsync("docker", ["network", "rm", name]).catch(() => {});
  }

  async runContainer(spec: ContainerSpec): Promise<void> {
    // create -> connect every network -> start: Traefik reads a container's IPs on its start event,
    // so a network attached after start (e.g. edge) is never routed to and the lab answers 504.
    const args = ["create", "--name", spec.name, "--cpus", String(spec.cpu), "--memory", spec.memory];
    if (spec.readOnly) args.push("--read-only");
    if (spec.noNewPrivileges) args.push("--security-opt", "no-new-privileges:true");
    if (spec.capDropAll) args.push("--cap-drop", "ALL");
    if (spec.user) args.push("--user", spec.user);
    if (spec.runtime) args.push("--runtime", spec.runtime);
    if (spec.pidsLimit) args.push("--pids-limit", String(spec.pidsLimit));
    if (spec.networks.length > 0) args.push("--network", spec.networks[0]);
    for (const a of spec.aliases ?? []) args.push("--network-alias", a);

    for (const mount of spec.tmpfs ?? []) {
      args.push("--tmpfs", mount);
    }
    for (const [k, v] of Object.entries(spec.env)) {
      args.push("-e", `${k}=${v}`);
    }
    for (const [k, v] of Object.entries(spec.labels ?? {})) {
      args.push("--label", `${k}=${v}`);
    }
    args.push(spec.image);
    await execFileAsync("docker", args);

    for (const extraNet of spec.networks.slice(1)) {
      await execFileAsync("docker", ["network", "connect", extraNet, spec.name]);
    }
    await execFileAsync("docker", ["start", spec.name]);
  }

  async exec(name: string, cmd: string[]): Promise<boolean> {
    return execFileAsync("docker", ["exec", name, ...cmd]).then(
      () => true,
      () => false
    );
  }

  async removeContainer(name: string): Promise<void> {
    await execFileAsync("docker", ["rm", "-f", name]).catch(() => {});
  }

  async pauseContainer(name: string): Promise<void> {
    await execFileAsync("docker", ["pause", name]).catch(() => {});
  }

  async unpauseContainer(name: string): Promise<void> {
    await execFileAsync("docker", ["unpause", name]).catch(() => {});
  }

  async listNames(kind: "container" | "network", prefix: string): Promise<string[]> {
    const args =
      kind === "container"
        ? ["ps", "-a", "--filter", `name=${prefix}`, "--format", "{{.Names}}"]
        : ["network", "ls", "--filter", `name=${prefix}`, "--format", "{{.Name}}"];
    const { stdout } = await execFileAsync("docker", args).catch(() => ({ stdout: "" }));
    // Docker's name filter matches substrings: keep true prefixes only.
    return String(stdout).split(/\r?\n/).map((s) => s.trim()).filter((s) => s.startsWith(prefix));
  }
}

export class MockDockerDriver implements DockerDriver {
  public networks = new Map<string, NetworkSpec>();
  public containers = new Map<string, ContainerSpec>();

  async createNetwork(spec: NetworkSpec): Promise<void> {
    this.networks.set(spec.name, spec);
  }

  async removeNetwork(name: string): Promise<void> {
    this.networks.delete(name);
  }

  async runContainer(spec: ContainerSpec): Promise<void> {
    this.containers.set(spec.name, spec);
  }

  async removeContainer(name: string): Promise<void> {
    this.containers.delete(name);
  }

  public paused = new Set<string>();

  async pauseContainer(name: string): Promise<void> {
    if (this.containers.has(name)) this.paused.add(name);
  }

  async unpauseContainer(name: string): Promise<void> {
    this.paused.delete(name);
  }

  async listNames(kind: "container" | "network", prefix: string): Promise<string[]> {
    const names = kind === "container" ? this.containers.keys() : this.networks.keys();
    return [...names].filter((n) => n.startsWith(prefix));
  }
}
