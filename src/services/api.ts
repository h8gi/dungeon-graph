import { Dungeon, GenerateConfig } from '../types/dungeon';

export async function generateDungeonApi(config: GenerateConfig): Promise<Dungeon> {
  const resp = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(text || `Generate failed: ${resp.statusText}`);
  }

  return resp.json();
}

export async function exportDungeon(url: string, filename: string, config: GenerateConfig): Promise<void> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });

  if (!resp.ok) {
    throw new Error(`Export failed: ${resp.statusText}`);
  }

  const blob = await resp.blob();
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
}
