import { calculateCalibrationYears, createCalibrationCache } from './src/utils/calibrationEngine';
import { PATCH_REGISTRY } from './src/utils/patchRegistry';

const cache = createCalibrationCache(1980, 11, 1, '子');
const y = calculateCalibrationYears('子', [], cache);
console.log("Base:", y);

const patches = Object.keys(PATCH_REGISTRY);
for (const p of patches) {
  const py = calculateCalibrationYears('子', [p], cache);
  console.log(p, py);
}
