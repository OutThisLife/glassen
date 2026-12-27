#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
cargo test --locked -p glass-core
cargo run --locked -p glass-core --example layouts -- --check
python3 scripts/gen-shader.py --check
