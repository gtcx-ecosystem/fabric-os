#!/usr/bin/env node
/**
 * CommOps — fleet comm provider inventory + deliverability scaffold gate.
 * Usage: node commops-deliverability-check.mjs [--write] [--json]
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const ECOSYSTEM = join(ROOT, '..');
const REGISTER = join(ROOT, 'pm/commops-friction-register.json');
const SUBSTRATE = join(ROOT, 'pm/commops-substrate-contract.json');
const OPS = join(ROOT, 'docs/operations/commops-as-a-service.md');
const OUT = join(ROOT, 'audit/evidence/commops-deliverability-check-latest.json');
const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');

const SENDGRID_INDICATORS = [
  { repo: 'terra-os', paths: ['platform/app/services/notification_providers.py'] },
  { repo: 'sensei-os', paths: ['platform/apps/api/src/services/email.ts'] },
];
const TWILIO_INDICATORS = [
  { repo: 'nyota-ai', paths: ['services/whatsapp_twilio.py', 'routes/whatsapp_twilio.py'] },
];
const AT_INDICATORS = [{ repo: 'terra-os', paths: ['platform/app/services/notification_providers.py'] }];

function repoRoot(repo) {
  return join(ECOSYSTEM, repo);
}

function anyPathExists(base, relPaths) {
  return relPaths.some((p) => existsSync(join(base, p)));
}

function scanConsumers(indicators, provider) {
  return indicators.map(({ repo, paths }) => {
    const base = repoRoot(repo);
    const present = existsSync(base) && anyPathExists(base, paths);
    return { repo, provider, present, paths };
  });
}

function main() {
  const gates = {};
  gates.register = { ok: existsSync(REGISTER) };
  gates.substrateContract = { ok: existsSync(SUBSTRATE) };
  gates.opsDoc = { ok: existsSync(OPS) };

  let webhookCount = 0;
  if (existsSync(SUBSTRATE)) {
    const sub = JSON.parse(readFileSync(SUBSTRATE, 'utf8'));
    webhookCount = sub.webhookIngress?.length ?? 0;
    gates.webhookMatrix = { ok: webhookCount >= 3, count: webhookCount };
    gates.smPaths = {
      ok: Boolean(
        sub.secretsManager?.sendgrid?.staging && sub.secretsManager?.twilio?.staging,
      ),
    };
  } else {
    gates.webhookMatrix = { ok: false, count: 0 };
    gates.smPaths = { ok: false };
  }

  const sendgridConsumers = scanConsumers(SENDGRID_INDICATORS, 'sendgrid');
  const twilioConsumers = scanConsumers(TWILIO_INDICATORS, 'twilio');
  const atConsumers = scanConsumers(AT_INDICATORS, 'africas-talking');
  const sendgridLive = sendgridConsumers.filter((c) => c.present);
  const twilioLive = twilioConsumers.filter((c) => c.present);
  const atLive = atConsumers.filter((c) => c.present);

  gates.providerDuplication = {
    ok: true,
    advisory: true,
    sendgrid: sendgridLive.length,
    twilio: twilioLive.length,
    africasTalking: atLive.length,
    note: 'COMM-FLEET-01 tracks consolidation — advisory until substrate migration',
  };

  let openP0 = 0;
  if (existsSync(REGISTER)) {
    const reg = JSON.parse(readFileSync(REGISTER, 'utf8'));
    const open = (reg.items ?? []).filter((i) => i.priority === 'P0' && i.status === 'open');
    openP0 = open.length;
    gates.openP0 = { ok: true, count: openP0, ids: open.map((i) => i.id), advisory: true };
  } else {
    gates.openP0 = { ok: false, count: 0 };
  }

  const structuralOk =
    gates.register.ok &&
    gates.substrateContract.ok &&
    gates.opsDoc.ok &&
    gates.webhookMatrix.ok &&
    gates.smPaths.ok;

  const witness = {
    schema: 'gtcx://fabric-os/commops-deliverability-check/v1',
    opsLane: 'CommOps',
    checkedAt: new Date().toISOString(),
    owner: 'fabric-os',
    gates,
    inventory: {
      sendgridConsumers: sendgridLive,
      twilioConsumers: twilioLive,
      africasTalkingConsumers: atLive,
      webhookIngressCount: webhookCount,
    },
    openP0,
    ok: structuralOk,
  };

  if (WRITE) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, `${JSON.stringify(witness, null, 2)}\n`);
  }

  if (JSON_OUT) console.log(JSON.stringify(witness, null, 2));
  else {
    for (const [k, v] of Object.entries(gates)) {
      const extra = v.count != null ? ` (${v.count})` : '';
      console.log(`${v.ok !== false ? 'OK' : 'FAIL'} ${k}${extra}`);
    }
    console.log(`\n${structuralOk ? 'PASS' : 'FAIL'} — CommOps deliverability scaffold`);
    if (WRITE) console.log(`witness: ${OUT}`);
  }
  process.exit(structuralOk ? 0 : 1);
}

main();
