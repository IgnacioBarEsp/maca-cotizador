// Exact rational arithmetic for money and quantities (D-044). Money is integer cents; quantities and factors
// arrive as decimal text. Nothing here uses floating point.

export class Rational {
  readonly num: bigint;
  readonly den: bigint;

  private constructor(num: bigint, den: bigint) {
    if (den === 0n) throw new RangeError('Denominador cero');
    const sign = den < 0n ? -1n : 1n;
    const divisor = gcd(abs(num), abs(den));
    this.num = (sign * num) / divisor;
    this.den = (sign * den) / divisor;
  }

  static of(num: bigint | number, den: bigint | number = 1n): Rational {
    return new Rational(BigInt(num), BigInt(den));
  }

  /** Parses a non-negative or negative decimal text such as "0.5", "12" or "-2.125". */
  static fromDecimal(text: string): Rational {
    const match = /^(-)?(\d+)(?:\.(\d+))?$/.exec(text.trim());
    if (!match) throw new RangeError(`Decimal inválido: ${text}`);
    const [, minus, whole, fraction = ''] = match;
    const num = BigInt(`${whole}${fraction}`) * (minus ? -1n : 1n);
    return new Rational(num, 10n ** BigInt(fraction.length));
  }

  add(other: Rational): Rational {
    return new Rational(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  sub(other: Rational): Rational {
    return new Rational(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  mul(other: Rational): Rational {
    return new Rational(this.num * other.num, this.den * other.den);
  }

  div(other: Rational): Rational {
    if (other.num === 0n) throw new RangeError('División entre cero');
    return new Rational(this.num * other.den, this.den * other.num);
  }

  isZero(): boolean {
    return this.num === 0n;
  }

  compare(other: Rational): number {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left === right ? 0 : left < right ? -1 : 1;
  }

  /** Rounds half up (away from zero for .5) to an integer. */
  roundHalfUp(): bigint {
    const twice = 2n * abs(this.num) + this.den;
    const rounded = twice / (2n * this.den);
    return this.num < 0n ? -rounded : rounded;
  }

  /** Decimal text with a fixed number of places, rounded half up. */
  toFixed(places: number): string {
    const scale = 10n ** BigInt(places);
    const scaled = this.mul(Rational.of(scale)).roundHalfUp();
    const negative = scaled < 0n;
    const digits = abs(scaled).toString().padStart(places + 1, '0');
    const whole = digits.slice(0, digits.length - places);
    const fraction = places > 0 ? `.${digits.slice(digits.length - places)}` : '';
    return `${negative ? '-' : ''}${whole}${fraction}`;
  }
}

function abs(value: bigint): bigint {
  return value < 0n ? -value : value;
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a === 0n ? 1n : a;
}
