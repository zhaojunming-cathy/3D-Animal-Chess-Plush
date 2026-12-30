#!/bin/zsh
set -eu
cd -- "${0:A:h}"
cd -- "$PWD"
echo "竹影木灵 · 棋谷奇遇"
echo "请把手机和电脑连到同一个可信 Wi-Fi。扫码和对战时请保持终端开启。"
for runtime in "${commands[node]:-}" "$HOME"/.nvm/versions/node/v*/bin/node(NOn) "/opt/homebrew/bin/node" "/usr/local/bin/node" "/Applications/ChatGPT.app/Contents/Resources/node"; do
  if [[ -x "$runtime" ]] && "$runtime" -e 'process.exit(Number(process.versions.node.split(".")[0])>=18?0:1)' 2>/dev/null; then
    exec "$runtime" "源码/phone.mjs"
  fi
done
echo "同网对战需要 Node.js 18 或更高版本。正在为你打开单机版。"
/usr/bin/open '竹影木灵-棋谷奇遇.html'
