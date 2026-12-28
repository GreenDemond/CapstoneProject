import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The real script, with a stand-in rsync and ssh that only write down what they were given. No server is contacted.
const script = fileURLToPath(new URL("../../scripts/deploy-site.sh", import.meta.url));

function deploy(...args) {
  const bin = mkdtempSync(join(tmpdir(), "deploy-test-"));
  const log = join(bin, "log");
  writeFileSync(join(bin, "rsync"), `#!/bin/bash\nprintf 'rsync:%s\\n' "$@" >> "${log}"\n[ "$1" = -e ] && "$2" host.test run\n`);
  writeFileSync(join(bin, "ssh"), `#!/bin/bash\nprintf 'ssh:%s\\n' "$@" >> "${log}"\n`);
  writeFileSync(join(bin, "node"), "#!/bin/bash\nexit 0\n"); // skip the build
  for (const name of ["rsync", "ssh", "node"]) chmodSync(join(bin, name), 0o755);
  writeFileSync(log, "");
  const { status, stdout, stderr } = spawnSync("bash", [script, ...args], { encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
  const lines = readFileSync(log, "utf8").split("\n").filter((line) => line !== "");
  rmSync(bin, { recursive: true });
  const given = (name) => lines.filter((line) => line.startsWith(`${name}:`)).map((line) => line.slice(name.length + 1));
  return { status, out: stdout + stderr, rsync: given("rsync"), ssh: given("ssh") };
}

test("with no options it is a dry run over plain ssh, as before", () => {
  const { status, rsync, ssh, out } = deploy("me@host.test:/var/www");
  assert.equal(status, 0, out);
  assert.ok(rsync.includes("-avvn"));
  assert.equal(rsync.at(-1), "me@host.test:/var/www/");
  assert.deepEqual(ssh, ["host.test", "run"]);
});

test("options after -- reach ssh whole, for the dry run and the real one", () => {
  const options = ["-p", "2222", "-i", "/keys/my key", "-o", "ProxyCommand=nc -x p:1 %h %p"];
  const dry = deploy("me@host.test:/var/www/", "--", ...options);
  assert.deepEqual(dry.ssh, [...options, "host.test", "run"], dry.out);
  assert.ok(dry.rsync.includes("-avvn"));
  const real = deploy("me@host.test:/var/www/", "--yes", "--", ...options);
  assert.deepEqual(real.ssh, [...options, "host.test", "run"], real.out);
  assert.ok(real.rsync.includes("-avv") && !real.rsync.includes("-avvn"));
});

test("anything unclear stops before rsync runs", () => {
  for (const args of [[], ["no-colon"], ["me@host.test:/a", "-p", "22"], ["me@host.test:/a", "--"], ["me@host.test:/a", "--Yes"], ["me@host.test:/a", "--yes", "extra"]]) {
    const { status, rsync } = deploy(...args);
    assert.equal(status, 2, args.join(" "));
    assert.deepEqual(rsync, []);
  }
});
