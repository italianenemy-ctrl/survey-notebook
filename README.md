# Survey Notebook

Taccuino digitale offline per rilievi e misure con teodolite/stazione totale.

## Funzioni incluse

- Creazione lavori con nome, operatore, data automatica e note.
- Sezioni libere create durante il rilievo.
- Misure con progressivo automatico, descrizione, X, Y, Z, quota/valore, note, data/ora e operatore.
- Pulsante rapido per nuova misura.
- Duplicazione dell'ultima misura della sezione.
- Ricerca, modifica, eliminazione e ordinamento.
- Salvataggio locale offline nel browser.
- Esportazione CSV.
- Esportazione PDF tramite funzione di stampa del browser.
- Manifest e service worker per installazione come PWA su Android.

## Avvio locale

Da questa cartella:

```powershell
& "C:\Users\danir\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" server.js
```

Poi apri:

```text
http://localhost:4180
```

Su Android, pubblicando la cartella su HTTPS o aprendo da un server locale, il browser permette di aggiungerla alla schermata Home.
