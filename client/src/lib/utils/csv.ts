/**
 * Download a CSV file of transactions
 * @param transactions Array of transactions to download
 */
export function downloadTransactionsCSV(transactions: any[]): void {
  if (!transactions.length) {
    alert('No transactions to export');
    return;
  }

  const headers = ['Date', 'Description', 'Category', 'Amount', 'Type', 'Status'];
  
  // Format data for CSV
  const csvData = [
    headers.join(','),
    ...transactions.map(t => {
      // Clean field values (escape commas, quotes, etc.)
      const date = new Date(t.date).toLocaleDateString();
      const description = t.description.replace(/,/g, ' ').replace(/"/g, '""');
      const category = t.category?.name || 'Uncategorized';
      const amount = t.amount.toString();
      const type = t.type;
      const status = t.status || 'Completed';
      
      return [date, `"${description}"`, category, amount, type, status].join(',');
    })
  ].join('\n');
  
  // Create a Blob and download link
  const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  link.setAttribute('href', url);
  link.setAttribute('download', `transactions-${new Date().toISOString().slice(0, 10)}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}