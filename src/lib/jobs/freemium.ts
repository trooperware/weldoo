import type { JobListItem } from './queries';

export function freemiumJob<T extends JobListItem>(job: T) {
  return {
    ...job,
    company: null,
    companies: null,
    company_id: null,
    training_providers: null,
    training_provider_id: null,
    display_company_name: null,
    employerHidden: true,
    external_apply_url: null,
    application_mode: 'weldoo' as const,
  };
}
