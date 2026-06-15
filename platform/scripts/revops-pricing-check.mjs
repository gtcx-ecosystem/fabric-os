#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const PRICING_SOR = join(ROOT, 'pm/revops-pricing-strategy.json');
const PRODUCT_GOALS = join(ROOT, 'pm/spec/product-goals.json');
const PRD_INDEX = join(ROOT, 'pm/product/prd-index.json');
const PRD_CHARTER = join(ROOT, 'pm/product/prds/prd-product-charter.md');
const REVOPS_REG = join(ROOT, 'pm/revops-friction-register.json');
const OUT = join(ROOT, 'audit/evidence/revops-pricing-check-latest.json');
const WRITE = process.argv.includes('--write');
const gates = { pricingSoR:{ok:existsSync(PRICING_SOR)}, tierCatalog:{ok:false,count:0}, productGoalsLink:{ok:false,path:null}, prdEconomicsLink:{ok:false}, prdRefs:{ok:false}, prdIndex:{ok:false}, revPrice01:{ok:false,status:'missing'} };
if (existsSync(PRICING_SOR)) { const p=JSON.parse(readFileSync(PRICING_SOR,'utf8')); const t=p.tiers??[]; gates.tierCatalog={ok:t.length>=3&&t.some(x=>x.id==='GR-T2-partial'),count:t.length}; gates.prdRefs={ok:Array.isArray(p.prdRefs)&&p.prdRefs.includes('prd-product-charter')}; }
if (existsSync(PRODUCT_GOALS)) { const pg=JSON.parse(readFileSync(PRODUCT_GOALS,'utf8')); const path=pg.economics?.pricingSoR??null; gates.productGoalsLink={ok:path==='pm/revops-pricing-strategy.json',path}; }
if (existsSync(PRD_CHARTER)) { const text=readFileSync(PRD_CHARTER,'utf8'); gates.prdEconomicsLink={ok:text.includes('revops-pricing-strategy.json')&&text.includes('## Economics')}; }
if (existsSync(PRD_INDEX)) { const idx=JSON.parse(readFileSync(PRD_INDEX,'utf8')); gates.prdIndex={ok:Boolean((idx.prds??[]).find(p=>p.id==='prd-product-charter')?.path)}; }
if (existsSync(REVOPS_REG)) { const reg=JSON.parse(readFileSync(REVOPS_REG,'utf8')); const item=(reg.items??[]).find(i=>i.id==='REV-PRICE-01'); gates.revPrice01={ok:item?.status==='done',status:item?.status??'missing'}; }
const ok=Object.values(gates).every(g=>g.ok);
const witness={schema:'gtcx://fabric-os/revops-pricing-check/v1',opsLane:'RevOps',frictionItem:'REV-PRICE-01',checkedAt:new Date().toISOString(),owner:'bridge-os',registerHost:'fabric-os',gates,ok};
if (WRITE){mkdirSync(dirname(OUT),{recursive:true});writeFileSync(OUT,JSON.stringify(witness,null,2)+'\n');}
for (const [k,v] of Object.entries(gates)) console.log((v.ok?'OK':'FAIL')+' '+k);
console.log('\n'+(ok?'PASS':'FAIL')+' — RevOps pricing strategy SoR');
process.exit(ok?0:1);
