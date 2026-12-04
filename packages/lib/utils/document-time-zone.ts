import { IANAZone } from 'luxon';

import { DEFAULT_DOCUMENT_TIME_ZONE } from '../constants/time-zones';

// Wider than TIME_ZONES (@vvo/tzdb), which omits legacy IANA names such as Asia/Calcutta that luxon resolves.
export const resolveDocumentTimeZone = (timeZone?: string) => {
  if (!timeZone) {
    return DEFAULT_DOCUMENT_TIME_ZONE;
  }

  return IANAZone.isValidZone(timeZone) ? timeZone : undefined;
};
