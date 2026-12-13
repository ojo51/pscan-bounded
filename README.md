# pscan-bounded

Bounded TCP port scanner for one host. Walks a small port range with a fixed
number of sockets in flight and prints open, closed, timeout, and error states.

## Quick start

    node --experimental-strip-types src/cli.ts 127.0.0.1 --ports 8000-8100 --concurrency 32

Or from a clone:

    git clone https://github.com/ojo51/pscan-bounded
    cd pscan-bounded
    node --experimental-strip-types src/cli.ts 127.0.0.1 --ports 22,80,443

## Flags

| flag | default | notes |
| --- | --- | --- |
| `--ports` | required | single port, `start-end`, or comma list |
| `--concurrency` | `32` | sockets in flight, 1..1024 |
| `--timeout` | `750` | per-port timeout in ms, 1..60000 |
| `--open-only` | off | drop closed, timeout, and error lines |
| `-h, --help` | | usage text |

The host is the only positional argument. Ranges are inclusive and results are
sorted by port number.

## Sample run

    $ node --experimental-strip-types src/cli.ts 127.0.0.1 --ports 8000-8003 --concurrency 4
    8000 open 1ms
    8001 closed 0ms
    8002 closed 0ms
    8003 timeout 750ms

Exit codes:

| code | meaning |
| --- | --- |
| 0 | scan finished |
| 1 | bad flags, host, or port spec |
| 2 | scanner error |

## Tests

    node --test --experimental-strip-types tests/
