export const total = [1, 2, 3].reduce((sum, x) => sum + x, 0);

export function check(value) {
  if (value == 1) {
    throw new Error();
  }
  return value;
}

export const thenable = { then() {} };

export const isNull = (value) => value === null;
export const isNullish = (value) => value == null;
