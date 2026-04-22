#!/usr/bin/env bash

# Script para gerar <pasta>.zip excluindo node_modules e dist
# Uso:
#   chmod +x ./gerar-zip.sh
#   ./gerar-zip.sh

set -euo pipefail

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
project_name="$(basename "$project_dir")"
zip_path="$(dirname "$project_dir")/${project_name}.zip"
tmp_dir="$(mktemp -d)"

exclude_dirs=("node_modules" "dist" ".git")
exclude_files=("gerar-zip.ps1" "gerar-zip.sh")

cleanup() {
  rm -rf "$tmp_dir"
}
trap cleanup EXIT

echo ""
echo "=== Gerando ${project_name}.zip ==="
echo ""

if [[ -f "$zip_path" ]]; then
  rm -f "$zip_path"
  echo "[1/4] Zip anterior removido."
else
  echo "[1/4] Nenhum zip anterior encontrado."
fi

echo "[2/4] Copiando arquivos com exclusoes..."

rsync_args=(-a)
for dir in "${exclude_dirs[@]}"; do
  rsync_args+=(--exclude="$dir/")
done
for file in "${exclude_files[@]}"; do
  rsync_args+=(--exclude="$file")
done

mkdir -p "$tmp_dir/$project_name"
rsync "${rsync_args[@]}" "$project_dir/" "$tmp_dir/$project_name/"

total_files="$(find "$tmp_dir/$project_name" -type f | wc -l | tr -d ' ')"
echo "     ${total_files} arquivos encontrados."

echo "[3/4] Compactando..."
(cd "$tmp_dir" && zip -qr "$zip_path" "$project_name")

echo "[4/4] Validando zip..."
unzip -tqq "$zip_path"

size_mb="$(du -m "$zip_path" | awk '{print $1}')"
zip_entries="$(zipinfo -1 "$zip_path" | wc -l | tr -d ' ')"

echo ""
echo "Zip criado com sucesso!"
echo "  Arquivo:  $zip_path"
echo "  Tamanho:  ${size_mb} MB"
echo "  Arquivos: ${zip_entries}"
echo ""
echo "Pastas no zip:"
zipinfo -1 "$zip_path" | awk -F/ 'NF>1 {print $1 "/" $2}' | sort -u | sed 's/^/  /'
echo ""
