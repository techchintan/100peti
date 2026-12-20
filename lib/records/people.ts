/** People as the forms need them. */
export type PersonOption = {_id: string; name: string};

/** Someone already saved, someone new by name, or nobody. */
export type PersonChoice = {id: string} | {name: string} | null;
