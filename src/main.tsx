import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './app/App';
import './styles/index.css';
import './styles/part-1.css';
import './styles/part-2.css';
import './styles/part-3.css';
import './styles/part-4.css';
import './styles/part-5.css';
import './styles/part-6.css';
import './styles/part-7.css';
import './styles/part-8.css';
import './styles/part-9.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter
      basename={import.meta.env.BASE_URL.replace(/\/$/, '')}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
