#!/usr/bin/env bash
# Usage: scripts/video/check_code.sh <demo.py> <data.ts> — checks the on-screen CODE equals the script (minus its header line).
diff <(tail -n +2 "$1" | sed '/^$/d') <(node -e "
const s=require('fs').readFileSync('$2','utf8');const m=s.match(/export const CODE = \[([\s\S]*?)\];/)[1];console.log(eval('['+m+']').join('\n'))") && echo "CODE_MATCH $2"
