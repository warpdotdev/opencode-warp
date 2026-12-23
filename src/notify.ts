import { writeFileSync } from "fs"

const LAST_BROKEN_STABLE = "v0.2026.03.25.08.24.stable_05"
const LAST_BROKEN_PREVIEW = "v0.2026.03.25.08.24.preview_05"

/**
 * Write to the controlling terminal, bypassing any stdout redirection
 * or terminal-multiplexer capture.
 *
 * Windows must not try /dev/tty: it does not throw there, it resolves to
 * <drive>:\dev\tty and the sequence ends up in a regular file.
 */
function writeTty(data: string): void {
  const devices =
    process.platform === "win32" ? ["CONOUT$", "CON"] : ["/dev/tty"]

  for (const device of devices) {
    try {
      writeFileSync(device, data)
      return
    } catch {
      // Device not available, try the next one
    }
  }

  try {
    const stream = process.stderr.isTTY ? process.stderr : process.stdout
    stream.write(data)
  } catch {
    // Silently ignore if no terminal is available
  }
}

/**
 * Send a Warp notification via OSC 777 escape sequence.
 * Only emits when Warp declares cli-agent protocol support,
 * avoiding garbled output in other terminals (and working over SSH).
 */
function warpNotify(title: string, body: string): void {
  if (!process.env.WARP_CLI_AGENT_PROTOCOL_VERSION) return

  // These builds set the protocol variable but cannot render structured
  // notifications. Mirrors claude-code-warp's should-use-structured.sh.
  const version = process.env.WARP_CLIENT_VERSION ?? ""
  if (version.includes("stable") && version <= LAST_BROKEN_STABLE) return
  if (version.includes("preview") && version <= LAST_BROKEN_PREVIEW) return

  writeTty(`\x1b]777;notify;${title};${body}\x07`)
}

export { warpNotify }
