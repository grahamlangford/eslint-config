export const copy = [1, 2, 3].reduce((list, x) => { list.push(x); return list; }, []);

export function check(value) {
  if (value == 1) {
    throw new Error();
  }
  return value;
}

export const thenable = { then() {} };

export const isNull = (value) => value === null;
export const isNullish = (value) => value == null;
