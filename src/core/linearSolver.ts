const PIVOT_EPSILON = 1e-12;

/**
 * Solves a linear system A * x = b using Gaussian Elimination with partial pivoting.
 * Returns null if the matrix is singular (e.g., short-circuited ideal voltage sources).
 */
export function solveLinearSystem(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  if (n === 0) return [];

  // Create augmented matrix [A | b] without mutating inputs
  const aug: number[][] = matrix.map((row, i) => [...row, rhs[i]]);

  for (let col = 0; col < n; col++) {
    // Partial pivoting: select row with largest absolute value in current column
    let pivotRow = col;
    let maxAbs = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      const candidate = Math.abs(aug[row][col]);
      if (candidate > maxAbs) {
        maxAbs = candidate;
        pivotRow = row;
      }
    }

    if (maxAbs < PIVOT_EPSILON) {
      return null;
    }

    if (pivotRow !== col) {
      const temp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = temp;
    }

    const pivotVal = aug[col][col];

    // Eliminate entries below the pivot
    for (let row = col + 1; row < n; row++) {
      const factor = aug[row][col] / pivotVal;
      if (factor === 0) continue;
      aug[row][col] = 0;
      for (let k = col + 1; k <= n; k++) {
        aug[row][k] -= factor * aug[col][k];
      }
    }
  }

  // Back substitution
  const x = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = aug[row][n];
    for (let col = row + 1; col < n; col++) {
      sum -= aug[row][col] * x[col];
    }
    x[row] = sum / aug[row][row];
  }

  return x;
}
