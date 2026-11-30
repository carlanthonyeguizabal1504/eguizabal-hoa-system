# CAE-HOA — Community Operations & Dues Ledger

- `index.html`: commercial application.
- `service-worker.js`: commercial offline cache; the preview is excluded.
- `demo.html`: separate sales preview with sample data.

For an existing installation, the app copies the matching pre-rebrand local data to the new `caehoa_` key only when the new key is absent; it leaves the old key untouched. JSON backups can also be restored. Data remains in the current browser and device. Open the commercial app online first and wait for the offline-ready indicator before relying on offline use.
