#!/usr/bin/env bash
# Screenshots one workspace tab of a demo video: tools/review.sh <slug> <tab> [extra screenshot flags]
cd "$(dirname "$0")/.."
f=suite/dashboard/components/studio.tsx
sed -i "s/export const REVIEW: { video: string | null; tab: string } = { video: [^,]*, tab: '[a-z]*' };/export const REVIEW: { video: string | null; tab: string } = { video: '$1', tab: '$2' };/" "$f"
sleep 2
npx dashagent screenshot --page videos --out ".dashagent-dev/screenshots/ws-$1-$2${4:+-$4}.png" "${@:3}" --json | tail -c 160
sed -i "s/export const REVIEW: { video: string | null; tab: string } = { video: [^,]*, tab: '[a-z]*' };/export const REVIEW: { video: string | null; tab: string } = { video: null, tab: 'overview' };/" "$f"
