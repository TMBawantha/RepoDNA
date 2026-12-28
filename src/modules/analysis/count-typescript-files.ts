import { classifyFile } from './file-classification';

export function countTypeScriptFiles(files: string[]): number {
  return files.filter((file) => {
    const name = file.slice(file.lastIndexOf('/') + 1);
    return classifyFile(name).language === 'TypeScript';
  }).length;
}
