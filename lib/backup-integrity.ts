
// Backup integrity: recursive secret stripping, checksum, restore validation.
// Local export/import restore is tested here; server backup restoration
// still needs S3/database infrastructure and is never claimed from this.
const SECRET_KEY = /(token|secret|password|api[_-]?key|credential|authorization|cookie|session)/i;
export function stripSecrets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripSecrets);
  if (value && typeof value === "object") {
    const out: Record<string,unknown> = {};
    for (const [k,v] of Object.entries(value as Record<string,unknown>)) {
      if (SECRET_KEY.test(k)) continue;
      out[k] = stripSecrets(v);
    }
    return out;
  }
  return value;
}
export function checksum(text: string): string {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i=0;i<text.length;i++){ const c=text.charCodeAt(i); h1=Math.imul(h1^c,0x01000193)>>>0; h2=Math.imul(h2+c,0x85ebca6b)>>>0; }
  return h1.toString(16).padStart(8,"0")+h2.toString(16).padStart(8,"0");
}
export interface BackupFile { app:string; version:number; exportedAt:string; checksum:string; data:unknown; }
export function buildVerifiedBackup(data: unknown, now = new Date().toISOString()): BackupFile {
  const safe = stripSecrets(data);
  return { app:"FAA AI Command Center", version:2, exportedAt:now, checksum:checksum(JSON.stringify(safe)), data:safe };
}
export function validateRestore(file: unknown): { ok:boolean; error:string; data:unknown } {
  if (!file || typeof file!=="object") return {ok:false,error:"Backup file is not a valid object.",data:null};
  const f = file as Partial<BackupFile>;
  if (f.app!=="FAA AI Command Center") return {ok:false,error:"Backup app name does not match FAA AI Command Center.",data:null};
  if (typeof f.checksum!=="string" || !("data" in f)) return {ok:false,error:"Backup checksum or data is missing.",data:null};
  if (checksum(JSON.stringify(f.data))!==f.checksum) return {ok:false,error:"Backup checksum mismatch. File was changed or corrupted. Restore refused.",data:null};
  return {ok:true,error:"",data:f.data};
}
