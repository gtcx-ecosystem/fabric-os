#!/usr/bin/env node
/**
 * AI/agentic repo profile check (fabric-os).
 *
 * Validates the Fabric-owned profile schema, fleet contract, and every discovered
 * repo-local AI profile. Missing sibling profiles are rollout gaps by default;
 * pass --strict to make them failures once adoption is complete.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const SCHEMA_PATH = join(ROOT, 'machine/spec/ai-agentic-profile.schema.json');
const CONTRACT_PATH = join(ROOT, 'machine/spec/fleet-ai-agentic-profiles.json');
const PACKS_PATH = join(ROOT, 'machine/spec/ai-agentic-operating-packs.json');
const OUT = join(ROOT, 'audit/evidence/ai-agentic-profile-check-latest.json');

const WRITE = process.argv.includes('--write');
const JSON_OUT = process.argv.includes('--json');
const STRICT = process.argv.includes('--strict');

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    return { __parseError: err instanceof Error ? err.message : String(err) };
  }
}

function gate(id, ok, detail = undefined) {
  return { id, ok, ...(detail === undefined ? {} : { detail }) };
}

function isObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function validateProfile(profile, expectedRepo) {
  const errors = [];
  const requiredTop = [
    '$schema',
    'version',
    'repo',
    'owner',
    'aiCriticality',
    'operatingPacks',
    'baselineRouting',
    'workloads',
    'budgets',
    'provisioning',
    'observability',
    'governance',
  ];

  for (const key of requiredTop) {
    if (!(key in profile)) errors.push(`missing ${key}`);
  }
  if (profile.$schema !== 'gtcx://fabric-os/ai-agentic-profile/v1') {
    errors.push('invalid $schema');
  }
  if (expectedRepo && profile.repo !== expectedRepo) {
    errors.push(`repo mismatch: expected ${expectedRepo}, got ${profile.repo}`);
  }
  if (!['none', 'low', 'medium', 'high', 'critical'].includes(profile.aiCriticality)) {
    errors.push('invalid aiCriticality');
  }

  const validPacks = new Set([
    'AI_AGENTIC_PROFILE',
    'CI_CD_INFRA_DEVOPS',
    'FLEET_COORDINATION',
    'AI_NATIVE_INTELLIGENCE',
    'MODEL_FRESHNESS',
    'ENTERPRISE_PERFORMANCE_DEPLOYMENT',
  ]);
  if (!Array.isArray(profile.operatingPacks) || profile.operatingPacks.length === 0) {
    errors.push('operatingPacks must be non-empty');
  } else {
    for (const pack of profile.operatingPacks) {
      if (!validPacks.has(pack)) errors.push(`unknown operating pack: ${pack}`);
    }
  }

  if (!isObject(profile.baselineRouting)) {
    errors.push('baselineRouting must be object');
  } else {
    if (profile.baselineRouting.routeThroughBaselineOs !== true) {
      errors.push('baselineRouting.routeThroughBaselineOs must be true');
    }
    if (
      !['min-cost', 'balanced', 'max-quality'].includes(profile.baselineRouting.defaultStrategy)
    ) {
      errors.push('invalid baselineRouting.defaultStrategy');
    }
    if (profile.baselineRouting.costGuardRequired !== true) {
      errors.push('baselineRouting.costGuardRequired must be true');
    }
  }

  if (!Array.isArray(profile.workloads) || profile.workloads.length === 0) {
    errors.push('workloads must be a non-empty array');
  } else {
    for (const [idx, workload] of profile.workloads.entries()) {
      const prefix = `workloads[${idx}]`;
      for (const key of [
        'id',
        'type',
        'latencyClass',
        'riskClass',
        'expectedMonthlyCalls',
        'expectedInputTokens',
        'expectedOutputTokens',
        'preferredModels',
        'fallbackModels',
        'requiresAuditLedger',
      ]) {
        if (!(key in workload)) errors.push(`${prefix} missing ${key}`);
      }
      if (!Array.isArray(workload.preferredModels) || workload.preferredModels.length === 0) {
        errors.push(`${prefix}.preferredModels must be non-empty`);
      }
      for (const key of ['expectedMonthlyCalls', 'expectedInputTokens', 'expectedOutputTokens']) {
        if (!Number.isInteger(workload[key]) || workload[key] < 0) {
          errors.push(`${prefix}.${key} must be non-negative integer`);
        }
      }
    }
  }

  if (!isObject(profile.budgets)) {
    errors.push('budgets must be object');
  } else {
    for (const key of ['monthlyUsd', 'perRequestSoftCapUsd', 'perRequestHardCapUsd']) {
      if (typeof profile.budgets[key] !== 'number' || profile.budgets[key] < 0) {
        errors.push(`budgets.${key} must be non-negative number`);
      }
    }
    if (profile.budgets.perRequestHardCapUsd < profile.budgets.perRequestSoftCapUsd) {
      errors.push('budgets hard cap must be >= soft cap');
    }
  }

  if (!isObject(profile.provisioning)) {
    errors.push('provisioning must be object');
  } else {
    for (const key of [
      'needsVectorStore',
      'needsQueue',
      'needsGpuEndpoint',
      'needsBedrock',
      'needsSageMaker',
      'needsVllmEndpoint',
    ]) {
      if (typeof profile.provisioning[key] !== 'boolean') {
        errors.push(`provisioning.${key} must be boolean`);
      }
    }
  }

  if (!isObject(profile.observability)) {
    errors.push('observability must be object');
  } else {
    if (
      !Array.isArray(profile.observability.trackBy) ||
      profile.observability.trackBy.length === 0
    ) {
      errors.push('observability.trackBy must be non-empty');
    }
    if (
      !Array.isArray(profile.observability.requiredMetrics) ||
      profile.observability.requiredMetrics.length === 0
    ) {
      errors.push('observability.requiredMetrics must be non-empty');
    }
    for (const required of ['repo', 'model', 'provider', 'taskClass']) {
      if (!profile.observability.trackBy?.includes(required)) {
        errors.push(`observability.trackBy must include ${required}`);
      }
    }
    for (const required of [
      'inputTokens',
      'outputTokens',
      'estimatedCostUsd',
      'latencyMs',
      'success',
    ]) {
      if (!profile.observability.requiredMetrics?.includes(required)) {
        errors.push(`observability.requiredMetrics must include ${required}`);
      }
    }
  }

  if (!isObject(profile.governance)) {
    errors.push('governance must be object');
  } else {
    if (!['R', 'A', 'S'].includes(profile.governance.authorityClass)) {
      errors.push('invalid governance.authorityClass');
    }
    if (
      !['public', 'internal', 'confidential', 'regulated', 'sovereign'].includes(
        profile.governance.dataSensitivity
      )
    ) {
      errors.push('invalid governance.dataSensitivity');
    }
  }

  return errors;
}

function profileAbsolutePath(expectedProfile) {
  return resolve(ROOT, expectedProfile);
}

function run() {
  const gates = [];

  const schemaExists = existsSync(SCHEMA_PATH);
  gates.push(gate('schema-present', schemaExists, 'machine/spec/ai-agentic-profile.schema.json'));
  const schema = schemaExists ? readJson(SCHEMA_PATH) : null;
  gates.push(gate('schema-parse', schemaExists && !schema.__parseError, schema?.__parseError));
  gates.push(
    gate('schema-id', schema?.$id === 'gtcx://fabric-os/ai-agentic-profile/v1', schema?.$id)
  );

  const contractExists = existsSync(CONTRACT_PATH);
  gates.push(
    gate('contract-present', contractExists, 'machine/spec/fleet-ai-agentic-profiles.json')
  );
  const contract = contractExists ? readJson(CONTRACT_PATH) : null;
  gates.push(
    gate('contract-parse', contractExists && !contract.__parseError, contract?.__parseError)
  );
  gates.push(
    gate(
      'contract-schema',
      contract?.$schema === 'gtcx://fabric-os/fleet-ai-agentic-profiles/v1',
      contract?.$schema
    )
  );
  gates.push(
    gate(
      'contract-repos',
      Array.isArray(contract?.repos) && contract.repos.length >= 10,
      contract?.repos?.length ?? 0
    )
  );

  const packsExists = existsSync(PACKS_PATH);
  gates.push(gate('packs-present', packsExists, 'machine/spec/ai-agentic-operating-packs.json'));
  const packs = packsExists ? readJson(PACKS_PATH) : null;
  gates.push(gate('packs-parse', packsExists && !packs.__parseError, packs?.__parseError));
  gates.push(
    gate(
      'packs-schema',
      packs?.$schema === 'gtcx://fabric-os/ai-agentic-operating-packs/v1',
      packs?.$schema
    )
  );
  gates.push(
    gate(
      'packs-count',
      Array.isArray(packs?.packs) && packs.packs.length >= 6,
      packs?.packs?.length ?? 0
    )
  );

  const repos = [];
  const missingProfiles = [];
  const invalidProfiles = [];
  let totalMonthlyBudgetUsd = 0;
  let expectedMonthlyCalls = 0;
  let gpuEndpointRequests = 0;
  let bedrockRequests = 0;
  let sageMakerRequests = 0;
  let vllmRequests = 0;

  for (const repo of contract?.repos ?? []) {
    const abs = profileAbsolutePath(repo.expectedProfile);
    const present = existsSync(abs);
    const item = {
      repo: repo.repo,
      classification: repo.classification,
      aiCriticality: repo.aiCriticality,
      expectedProfile: repo.expectedProfile,
      present,
      valid: false,
      errors: [],
    };
    if (!present) {
      missingProfiles.push(repo.repo);
    } else {
      const profile = readJson(abs);
      if (profile.__parseError) {
        item.errors.push(profile.__parseError);
      } else {
        item.errors = validateProfile(profile, repo.repo);
        item.valid = item.errors.length === 0;
        if (item.valid) {
          totalMonthlyBudgetUsd += profile.budgets?.monthlyUsd ?? 0;
          for (const workload of profile.workloads ?? []) {
            expectedMonthlyCalls += workload.expectedMonthlyCalls ?? 0;
          }
          if (profile.provisioning?.needsGpuEndpoint) gpuEndpointRequests += 1;
          if (profile.provisioning?.needsBedrock) bedrockRequests += 1;
          if (profile.provisioning?.needsSageMaker) sageMakerRequests += 1;
          if (profile.provisioning?.needsVllmEndpoint) vllmRequests += 1;
        }
      }
      if (!item.valid) invalidProfiles.push({ repo: repo.repo, errors: item.errors });
    }
    repos.push(item);
  }

  gates.push(gate('profiles-valid-when-present', invalidProfiles.length === 0, invalidProfiles));
  gates.push(
    gate('profiles-present', STRICT ? missingProfiles.length === 0 : true, missingProfiles)
  );

  const presentCount = repos.filter((r) => r.present).length;
  const validCount = repos.filter((r) => r.valid).length;
  const adoptionPercent = repos.length === 0 ? 0 : Math.round((presentCount / repos.length) * 100);

  const ok = gates.every((g) => g.ok);
  const witness = {
    $schema: 'gtcx://fabric-os/ai-agentic-profile-check/v1',
    version: '0.1.0',
    generatedAt: new Date().toISOString(),
    repo: 'fabric-os',
    ok,
    strict: STRICT,
    gates,
    summary: {
      repoCount: repos.length,
      presentCount,
      validCount,
      missingCount: missingProfiles.length,
      adoptionPercent,
      totalMonthlyBudgetUsd,
      expectedMonthlyCalls,
      provisioningDemand: {
        gpuEndpointRequests,
        bedrockRequests,
        sageMakerRequests,
        vllmRequests,
      },
    },
    missingProfiles,
    invalidProfiles,
    repos,
    sources: {
      schema: 'machine/spec/ai-agentic-profile.schema.json',
      contract: 'machine/spec/fleet-ai-agentic-profiles.json',
      operatingPacks: 'machine/spec/ai-agentic-operating-packs.json',
      runbook: 'docs/operations/ai/repo-ai-agentic-profiles.md',
    },
  };

  if (WRITE) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, `${JSON.stringify(witness, null, 2)}\n`);
  }

  if (JSON_OUT) {
    console.log(JSON.stringify(witness, null, 2));
  } else {
    console.log('=== AI/agentic profile check ===\n');
    for (const g of gates) {
      console.log(`${g.ok ? 'OK' : 'FAIL'} ${g.id}`);
    }
    console.log(
      `\n${ok ? 'PASS' : 'FAIL'} — profiles ${presentCount}/${repos.length} present, ${validCount}/${repos.length} valid, adoption ${adoptionPercent}%`
    );
    if (missingProfiles.length) {
      console.log(`missing: ${missingProfiles.join(', ')}`);
    }
    if (WRITE) console.log(`witness: ${OUT}`);
  }

  process.exit(ok ? 0 : 1);
}

run();
