#!/usr/bin/env bash
# Демонстрація сценарію зміни статусу рецепта.
# Запуск: bash scripts/demo.sh  (сервер і Mailpit мають працювати)
BASE="${BASE:-http://localhost:3000}"

echo "=== ТЕСТУВАННЯ ЕНДПОІНТА ЗМІНИ СТАТУСУ ТА НОТИФІКАЦІЙ ==="
echo
echo "> PATCH /prescriptions/101/status"
curl -s -i -X PATCH "$BASE/prescriptions/101/status" \
  -H 'Content-Type: application/json' \
  -d '{"status":"APPROVED","customerEmail":"client@example.com","pharmacistComment":"Рецепт перевірено."}'
echo
echo
echo "=== SSE-ПОТІК (перші 2 події, ~5 с) ==="
timeout 7 curl -s -N "$BASE/notifications/events/stream"
echo
echo "Листи: http://localhost:8025"
