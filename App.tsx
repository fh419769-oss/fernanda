

import React, { useState, useEffect, useCallback } from 'react';
import type { User, Receipt, Intention } from './types';
import { exportToWord } from './services/wordExporter';
import { ReceiptIcon, SearchIcon, PrayIcon, ReportIcon, TrashIcon, LogoutIcon } from './components/Icons';

// --- Custom Hooks ---
function useLocalStorage<T,>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue: React.Dispatch<React.SetStateAction<T>> = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
}

// --- Helper Functions ---
const getTodayDateString = () => new Date().toISOString().split('T')[0];

// --- Sub-Components (defined outside main component to prevent re-renders) ---

interface AuthFormProps {
  title: string;
  buttonText: string;
  onSubmit: (username: string, passwordHash: string) => void;
  switchForm: () => void;
  switchText: string;
  switchLinkText: string;
}

const AuthForm: React.FC<AuthFormProps> = ({ title, buttonText, onSubmit, switchForm, switchText, switchLinkText }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!username || !password) {
            setError('Usuario y contraseña son requeridos.');
            return;
        }
        setError('');
        onSubmit(username, password); // In a real app, hash the password
    };
    
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-lg">
                <div className="text-center">
                    <h1 className="text-4xl font-bold text-gray-800">Parroquia San Isidro Labrador</h1>
                    <h2 className="mt-2 text-2xl font-semibold text-gray-600">{title}</h2>
                </div>
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    {error && <p className="text-red-500 text-center">{error}</p>}
                    <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                            <input
                                id="username"
                                name="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                                placeholder="Usuario"
                            />
                        </div>
                        <div>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                                placeholder="Contraseña"
                            />
                        </div>
                    </div>
                    <div>
                        <button
                            type="submit"
                            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            {buttonText}
                        </button>
                    </div>
                </form>
                <p className="text-sm text-center text-gray-600">
                    {switchText}{' '}
                    <button onClick={switchForm} className="font-medium text-indigo-600 hover:text-indigo-500">
                        {switchLinkText}
                    </button>
                </p>
            </div>
        </div>
    );
};

interface ViewProps {
    receipts: Receipt[];
    setReceipts: React.Dispatch<React.SetStateAction<Receipt[]>>;
    intentions: Intention[];
    setIntentions: React.Dispatch<React.SetStateAction<Intention[]>>;
}

const ReceiptRegistrationView: React.FC<ViewProps> = ({ receipts, setReceipts }) => {
    const [folio, setFolio] = useState('');
    const [requesterName, setRequesterName] = useState('');
    const [celebrationType, setCelebrationType] = useState('');
    const [date, setDate] = useState(getTodayDateString());
    const [time, setTime] = useState('19:00');
    const [location, setLocation] = useState('Templo Parroquial');
    const [totalCost, setTotalCost] = useState(0);
    const [amountPaid, setAmountPaid] = useState(0);
    const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

    const handleFolioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newFolio = e.target.value.toUpperCase();
        setFolio(newFolio);
        const existingReceipt = receipts.find(r => r.folio === newFolio);
        if (existingReceipt) {
            setRequesterName(existingReceipt.requesterName);
            setCelebrationType(existingReceipt.celebrationType);
            setDate(existingReceipt.date);
            setTime(existingReceipt.time);
            setLocation(existingReceipt.location);
            setTotalCost(existingReceipt.totalCost);
        }
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!folio || !requesterName || !celebrationType || totalCost <= 0 || amountPaid <= 0) {
            setMessage({type: 'error', text: 'Por favor, complete todos los campos obligatorios.'});
            return;
        }

        const newReceipt: Receipt = {
            id: Date.now().toString(),
            folio,
            requesterName,
            celebrationType,
            date,
            time,
            location,
            totalCost,
            amountPaid,
        };

        setReceipts(prev => [...prev, newReceipt]);
        setMessage({type: 'success', text: `Recibo ${folio} guardado exitosamente.`});

        // Reset form
        setFolio('');
        setRequesterName('');
        setCelebrationType('');
        setDate(getTodayDateString());
        setTime('19:00');
        setLocation('Templo Parroquial');
        setTotalCost(0);
        setAmountPaid(0);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Registro de Pagos de Celebraciones</h2>
            <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input type="text" placeholder="Número de Recibo (Folio)" value={folio} onChange={handleFolioChange} className="p-2 border rounded"/>
                    <input type="text" placeholder="Nombre del Solicitante" value={requesterName} onChange={e => setRequesterName(e.target.value)} className="p-2 border rounded"/>
                    <input type="text" placeholder="Tipo de Celebración" value={celebrationType} onChange={e => setCelebrationType(e.target.value)} className="p-2 border rounded"/>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)} className="p-2 border rounded"/>
                    <input type="time" value={time} onChange={e => setTime(e.target.value)} className="p-2 border rounded"/>
                    <input type="text" placeholder="Lugar" value={location} onChange={e => setLocation(e.target.value)} className="p-2 border rounded"/>
                    <input type="number" placeholder="Costo Total" value={totalCost} onChange={e => setTotalCost(parseFloat(e.target.value) || 0)} className="p-2 border rounded"/>
                    <input type="number" placeholder="Deja a Cuenta" value={amountPaid} onChange={e => setAmountPaid(parseFloat(e.target.value) || 0)} className="p-2 border rounded"/>
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 transition">Guardar Recibo</button>
                {message && <p className={`mt-4 text-center p-2 rounded ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{message.text}</p>}
            </form>
        </div>
    );
};

const ReceiptSearchView: React.FC<ViewProps> = ({ receipts }) => {
    const [searchType, setSearchType] = useState<'folio' | 'name' | 'celebration'>('folio');
    const [folio1, setFolio1] = useState('');
    const [folio2, setFolio2] = useState('');
    const [name, setName] = useState('');
    const [celebration, setCelebration] = useState('');
    const [results, setResults] = useState<any>(null);

    const handleSearch = () => {
        setResults(null);
        if (searchType === 'folio' && folio1) {
            const foliosToSearch = [folio1.toUpperCase()];
            if (folio2) foliosToSearch.push(folio2.toUpperCase());
            
            const relevantReceipts = receipts.filter(r => foliosToSearch.includes(r.folio));
            if(relevantReceipts.length === 0) {
                 setResults({ message: 'No se encontraron recibos con ese folio.' });
                 return;
            }

            const totalCost = relevantReceipts[0].totalCost;
            const totalPaid = relevantReceipts.reduce((sum, r) => sum + r.amountPaid, 0);
            const remaining = totalCost - totalPaid;
            const isPaid = remaining <= 0;

            setResults({
                type: 'folio',
                receipts: relevantReceipts,
                totalCost,
                totalPaid,
                remaining,
                isPaid,
            });

        } else if (searchType === 'name' && name) {
            const found = receipts.filter(r => r.requesterName.toLowerCase().includes(name.toLowerCase()));
            setResults({ type: 'list', receipts: found });
        } else if (searchType === 'celebration' && celebration) {
            const found = receipts.filter(r => r.celebrationType.toLowerCase().includes(celebration.toLowerCase()));
            setResults({ type: 'list', receipts: found });
        }
    };
    
    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Consulta de Recibos</h2>
            <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="flex border-b mb-4">
                    <button onClick={() => setSearchType('folio')} className={`px-4 py-2 ${searchType === 'folio' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500'}`}>Por Folio</button>
                    <button onClick={() => setSearchType('name')} className={`px-4 py-2 ${searchType === 'name' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500'}`}>Por Nombre</button>
                    <button onClick={() => setSearchType('celebration')} className={`px-4 py-2 ${searchType === 'celebration' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500'}`}>Por Celebración</button>
                </div>

                <div className="flex gap-2 mb-4">
                    {searchType === 'folio' && <>
                        <input type="text" placeholder="Folio 1" value={folio1} onChange={e => setFolio1(e.target.value)} className="p-2 border rounded w-full"/>
                        <input type="text" placeholder="Folio 2 (Opcional)" value={folio2} onChange={e => setFolio2(e.target.value)} className="p-2 border rounded w-full"/>
                    </>}
                    {searchType === 'name' && <input type="text" placeholder="Nombre del solicitante" value={name} onChange={e => setName(e.target.value)} className="p-2 border rounded w-full"/>}
                    {searchType === 'celebration' && <input type="text" placeholder="Tipo de celebración" value={celebration} onChange={e => setCelebration(e.target.value)} className="p-2 border rounded w-full"/>}
                    <button onClick={handleSearch} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Buscar</button>
                </div>

                {results && (
                    <div className="mt-6">
                        {results.message && <p className="text-center text-gray-600">{results.message}</p>}
                        {results.type === 'folio' && (
                            <div>
                                <h3 className="text-xl font-semibold mb-2">Resultados para Folio: {results.receipts[0].folio}</h3>
                                <p><strong>Solicitante:</strong> {results.receipts[0].requesterName}</p>
                                <p><strong>Celebración:</strong> {results.receipts[0].celebrationType} el {results.receipts[0].date}</p>
                                <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                                    <div className="p-4 bg-gray-100 rounded-lg">
                                        <p className="text-sm text-gray-500">Costo Total</p>
                                        <p className="text-2xl font-bold">${results.totalCost.toFixed(2)}</p>
                                    </div>
                                    <div className="p-4 bg-green-100 rounded-lg">
                                        <p className="text-sm text-green-700">Total Pagado</p>
                                        <p className="text-2xl font-bold text-green-800">${results.totalPaid.toFixed(2)}</p>
                                    </div>
                                    <div className={`p-4 rounded-lg ${results.isPaid ? 'bg-blue-100' : 'bg-red-100'}`}>
                                        <p className={`text-sm ${results.isPaid ? 'text-blue-700' : 'text-red-700'}`}>Restante</p>
                                        <p className={`text-2xl font-bold ${results.isPaid ? 'text-blue-800' : 'text-red-800'}`}>${results.remaining.toFixed(2)}</p>
                                    </div>
                                </div>
                                <div className={`mt-4 p-4 rounded-lg text-center text-xl font-bold ${results.isPaid ? 'bg-green-200 text-green-900' : 'bg-red-200 text-red-900'}`}>
                                    {results.isPaid ? 'PAGADO' : 'NO ESTA LIQUIDADO'}
                                </div>
                            </div>
                        )}
                        {results.type === 'list' && (
                           <div className="overflow-x-auto">
                             <table className="min-w-full bg-white">
                                <thead className="bg-gray-200">
                                    <tr>
                                        <th className="py-2 px-4">Folio</th>
                                        <th className="py-2 px-4">Solicitante</th>
                                        <th className="py-2 px-4">Celebración</th>
                                        <th className="py-2 px-4">Fecha</th>
                                        <th className="py-2 px-4">Total</th>
                                        <th className="py-2 px-4">Pagado</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {results.receipts.map((r: Receipt) => (
                                        <tr key={r.id} className="border-b">
                                            <td className="py-2 px-4">{r.folio}</td>
                                            <td className="py-2 px-4">{r.requesterName}</td>
                                            <td className="py-2 px-4">{r.celebrationType}</td>
                                            <td className="py-2 px-4">{r.date}</td>
                                            <td className="py-2 px-4">${r.totalCost.toFixed(2)}</td>
                                            <td className="py-2 px-4">${r.amountPaid.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                           </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

const IntentionsView: React.FC<ViewProps> = ({ intentions, setIntentions }) => {
    const [view, setView] = useState<'8am' | '7pm'>('8am');
    const [person, setPerson] = useState('');
    const [message, setMessage] = useState<string | null>(null);

    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    const filteredIntentions = intentions.filter(i => {
        const intentionDate = new Date(i.date);
        return i.time === view && intentionDate.getMonth() === currentMonth && intentionDate.getFullYear() === currentYear;
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!person) return;
        if(filteredIntentions.length >= 20) {
            setMessage("Límite de 20 intenciones alcanzado para este horario.");
            return;
        }

        const newIntention: Intention = {
            id: Date.now().toString(),
            person,
            time: view,
            date: getTodayDateString(),
            amountPaid: 25,
        };
        setIntentions(prev => [...prev, newIntention]);
        setPerson('');
        setMessage("Intención agregada exitosamente.");
        setTimeout(() => setMessage(null), 3000);
    };

    const handleExport = () => {
        const title = `Intenciones - ${view === '8am' ? '8:00 AM' : '7:00 PM'} - ${new Date().toLocaleString('es-MX', { month: 'long', year: 'numeric' })}`;
        let content = `<h1>${title}</h1><ul>`;
        filteredIntentions.forEach(i => {
            content += `<li>Por: <strong>${i.person}</strong> (Registrado el ${new Date(i.date).toLocaleDateString('es-MX')})</li>`;
        });
        content += '</ul>';
        exportToWord(title, content);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Registro de Intenciones del Mes</h2>
            <div className="flex border-b mb-4">
                <button onClick={() => setView('8am')} className={`px-4 py-2 ${view === '8am' ? 'border-b-2 border-yellow-500 text-yellow-600' : 'text-gray-500'}`}>Misa de 8:00 AM</button>
                <button onClick={() => setView('7pm')} className={`px-4 py-2 ${view === '7pm' ? 'border-b-2 border-purple-500 text-purple-600' : 'text-gray-500'}`}>Misa de 7:00 PM</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h3 className="text-xl font-semibold mb-4">Agregar Intención</h3>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <input type="text" placeholder="¿Por quién piden?" value={person} onChange={e => setPerson(e.target.value)} className="p-2 border rounded w-full" />
                        <div className="text-lg font-medium text-gray-700">Costo: $25.00</div>
                        <button type="submit" className="w-full bg-green-600 text-white p-2 rounded hover:bg-green-700">Agregar</button>
                        {message && <p className="text-center mt-2">{message}</p>}
                    </form>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold">Intenciones Registradas ({filteredIntentions.length} / 20)</h3>
                        <button onClick={handleExport} className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">Exportar a Word</button>
                    </div>
                    <ul className="space-y-2 max-h-80 overflow-y-auto">
                        {filteredIntentions.map(i => <li key={i.id} className="p-2 bg-gray-100 rounded">Por: <strong>{i.person}</strong></li>)}
                         {filteredIntentions.length === 0 && <p className="text-gray-500">No hay intenciones registradas para este horario.</p>}
                    </ul>
                </div>
            </div>
        </div>
    );
};

const ReportsView: React.FC<ViewProps> = ({ receipts }) => {

    const generateReport = (period: 'week' | 'month') => {
        const now = new Date();
        const start = new Date(now);
        if (period === 'week') {
            start.setDate(now.getDate() - now.getDay()); // Start of the week (Sunday)
        } else {
            start.setDate(1); // Start of the month
        }
        start.setHours(0, 0, 0, 0);

        const filteredReceipts = receipts.filter(r => new Date(r.date) >= start);

        const totalIncome = filteredReceipts.reduce((sum, r) => sum + r.amountPaid, 0);

        const title = `Reporte ${period === 'week' ? 'Semanal' : 'Mensual'}`;
        let content = `<h1>${title}</h1>`;
        content += `<p><strong>Ingreso Total: $${totalIncome.toFixed(2)}</strong></p>`;
        content += `<table><thead><tr><th>Fecha</th><th>Celebración</th><th>Solicitante</th><th>Costo Total</th><th>Total Pagado</th><th>Estado</th></tr></thead><tbody>`;
        
        const groupedByFolio = filteredReceipts.reduce((acc, r) => {
            acc[r.folio] = acc[r.folio] || [];
            acc[r.folio].push(r);
            return acc;
        }, {} as Record<string, Receipt[]>);
        
        // FIX: Replaced Object.values().forEach() with a for...of loop over Object.keys() to avoid potential type inference issues with Object.values() in some TypeScript environments, which can lead to the error "Property 'reduce' does not exist on type 'unknown'".
        for (const folio of Object.keys(groupedByFolio)) {
            const folioReceipts = groupedByFolio[folio];
            const first = folioReceipts[0];
            const totalPaid = folioReceipts.reduce((sum, r) => sum + r.amountPaid, 0);
            const isPaid = totalPaid >= first.totalCost;
            content += `<tr class="${!isPaid ? 'unpaid' : ''}">
                <td>${first.date}</td>
                <td>${first.celebrationType}</td>
                <td>${first.requesterName}</td>
                <td>$${first.totalCost.toFixed(2)}</td>
                <td>$${totalPaid.toFixed(2)}</td>
                <td>${isPaid ? 'Liquidada' : 'No Liquidada'}</td>
            </tr>`;
        }

        content += '</tbody></table>';
        exportToWord(title, content);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Generación de Reportes</h2>
            <div className="bg-white p-6 rounded-lg shadow-md flex gap-4">
                <button onClick={() => generateReport('week')} className="flex-1 bg-purple-600 text-white p-4 rounded hover:bg-purple-700 text-lg font-semibold">Generar Reporte Semanal</button>
                <button onClick={() => generateReport('month')} className="flex-1 bg-teal-600 text-white p-4 rounded hover:bg-teal-700 text-lg font-semibold">Generar Reporte Mensual</button>
            </div>
        </div>
    );
};

const DataDeletionView: React.FC<ViewProps> = ({ receipts, setReceipts }) => {
    const [folio, setFolio] = useState('');
    const [found, setFound] = useState<Receipt[]>([]);
    const [message, setMessage] = useState('');

    const handleSearch = () => {
        setMessage('');
        const matching = receipts.filter(r => r.folio.toUpperCase() === folio.toUpperCase());
        setFound(matching);
        if (matching.length === 0) {
            setMessage('No se encontraron recibos con ese folio.');
        }
    };
    
    const handleDelete = () => {
        if(window.confirm(`¿Está seguro de que desea eliminar ${found.length} registro(s) con el folio ${folio}? Esta acción no se puede deshacer.`)) {
            setReceipts(prev => prev.filter(r => r.folio.toUpperCase() !== folio.toUpperCase()));
            setMessage(`Registros con folio ${folio} eliminados.`);
            setFound([]);
            setFolio('');
        }
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Eliminar Datos por Folio</h2>
            <div className="bg-white p-6 rounded-lg shadow-md">
                 <div className="flex gap-2 mb-4">
                    <input type="text" placeholder="Número de Folio a eliminar" value={folio} onChange={e => setFolio(e.target.value)} className="p-2 border rounded w-full"/>
                    <button onClick={handleSearch} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Buscar</button>
                </div>
                {message && <p className="text-center my-4">{message}</p>}
                {found.length > 0 && (
                    <div>
                        <h3 className="font-semibold">Recibos encontrados para el folio "{folio}":</h3>
                        <ul className="list-disc pl-5 my-2">
                            {found.map(r => <li key={r.id}>{r.celebrationType} - ${r.amountPaid} pagado el {r.date}</li>)}
                        </ul>
                        <button onClick={handleDelete} className="w-full bg-red-600 text-white p-2 rounded hover:bg-red-700">Eliminar Todos los Registros de este Folio</button>
                    </div>
                )}
            </div>
        </div>
    );
};


// --- Main App Component ---

type View = 'register' | 'search' | 'intentions' | 'reports' | 'delete';

export default function App() {
    const [page, setPage] = useState<'login' | 'register' | 'app'>('login');
    const [currentUser, setCurrentUser] = useLocalStorage<User | null>('currentUser', null);
    const [users, setUsers] = useLocalStorage<User[]>('users', []);
    const [receipts, setReceipts] = useLocalStorage<Receipt[]>('receipts', []);
    const [intentions, setIntentions] = useLocalStorage<Intention[]>('intentions', []);
    const [currentView, setCurrentView] = useState<View>('register');
    
    useEffect(() => {
        if (currentUser) {
            setPage('app');
        } else {
            setPage('login');
        }
    }, [currentUser]);

    const handleLogin = (username: string, passwordHash: string) => {
        const user = users.find(u => u.username === username && u.passwordHash === passwordHash);
        if (user) {
            setCurrentUser(user);
        } else {
            alert('Usuario o contraseña incorrectos.');
        }
    };

    const handleRegister = (username: string, passwordHash: string) => {
        if (users.some(u => u.username === username)) {
            alert('El nombre de usuario ya existe.');
        } else {
            const newUser = { username, passwordHash };
            setUsers(prev => [...prev, newUser]);
            setCurrentUser(newUser);
        }
    };
    
    const handleLogout = () => {
        setCurrentUser(null);
    };

    const navItems: { view: View, label: string, icon: React.FC<{className?: string}> }[] = [
        { view: 'register', label: 'Registrar Recibo', icon: ReceiptIcon },
        { view: 'search', label: 'Consultar Recibos', icon: SearchIcon },
        { view: 'intentions', label: 'Intenciones', icon: PrayIcon },
        { view: 'reports', label: 'Reportes', icon: ReportIcon },
        { view: 'delete', label: 'Eliminar Datos', icon: TrashIcon },
    ];
    
    const renderView = () => {
        const props = { receipts, setReceipts, intentions, setIntentions };
        switch(currentView) {
            case 'register': return <ReceiptRegistrationView {...props} />;
            case 'search': return <ReceiptSearchView {...props} />;
            case 'intentions': return <IntentionsView {...props} />;
            case 'reports': return <ReportsView {...props} />;
            case 'delete': return <DataDeletionView {...props} />;
            default: return <ReceiptRegistrationView {...props} />;
        }
    }

    if (page === 'login') return <AuthForm title="Iniciar Sesión" buttonText="Ingresar" onSubmit={handleLogin} switchForm={() => setPage('register')} switchText="¿No tienes una cuenta?" switchLinkText="Regístrate"/>;
    if (page === 'register') return <AuthForm title="Crear Cuenta" buttonText="Registrar" onSubmit={handleRegister} switchForm={() => setPage('login')} switchText="¿Ya tienes una cuenta?" switchLinkText="Inicia Sesión"/>;
    
    return (
        <div className="flex h-screen bg-gray-100">
            <aside className="w-64 bg-gray-800 text-white flex flex-col">
                <div className="h-16 flex items-center justify-center text-xl font-bold border-b border-gray-700">
                    San Isidro Labrador
                </div>
                <nav className="flex-1 px-2 py-4 space-y-2">
                    {navItems.map(item => (
                        <button
                            key={item.view}
                            onClick={() => setCurrentView(item.view)}
                            className={`w-full flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                                currentView === item.view ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                            }`}
                        >
                            <item.icon className="mr-3 h-6 w-6"/>
                            {item.label}
                        </button>
                    ))}
                </nav>
                <div className="px-2 py-4 border-t border-gray-700">
                     <button
                        onClick={handleLogout}
                        className="w-full flex items-center px-4 py-2 rounded-md text-sm font-medium transition-colors text-gray-300 hover:bg-gray-700 hover:text-white"
                     >
                        <LogoutIcon className="mr-3 h-6 w-6"/>
                        Cerrar Sesión
                    </button>
                </div>
            </aside>
            <main className="flex-1 overflow-y-auto">
                {renderView()}
            </main>
        </div>
    );
}