import { eq, or } from 'drizzle-orm';
import type { Executor } from '../../db/client.js';
import { countryRates } from '../../db/schema.js';

// Other common ways to write a country that has its own rate.
const codeByAlias = new Map([
  ['united states', 'US'],
  ['united states of america', 'US'],
]);

export class CountryRateRepository {
  constructor(private readonly db: Executor) {}

  /** Finds a rate by country code or name. MySQL's default collation ignores letter case. */
  async findRate(country: string): Promise<number | undefined> {
    const codeOrName = codeByAlias.get(country.toLowerCase()) ?? country;
    const [match] = await this.db
      .select({ rate: countryRates.rate })
      .from(countryRates)
      .where(or(eq(countryRates.countryCode, codeOrName), eq(countryRates.name, codeOrName)));
    return match?.rate;
  }
}
