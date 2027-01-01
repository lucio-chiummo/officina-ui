import '@officina/ui/tokens.css';
import '@officina/ui/styles.css';

import './app.css';
import { createRoot } from 'react-dom/client';

import { OrdersApp } from './OrdersApp';

createRoot(document.getElementById('root')!).render(<OrdersApp />);
