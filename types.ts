
export interface User {
  username: string;
  passwordHash: string;
}

export interface Receipt {
  id: string;
  folio: string;
  requesterName: string;
  celebrationType: string;
  date: string;
  time: string;
  location: string;
  totalCost: number;
  amountPaid: number;
}

export interface Intention {
  id:string;
  person: string;
  time: '8am' | '7pm';
  date: string;
  amountPaid: number;
}
