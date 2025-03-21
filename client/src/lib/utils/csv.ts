/**
 * Convert an array of transactions to CSV format
 * @param transactions Array of transaction objects
 * @returns CSV string
 */
export const convertTransactionsToCSV = (transactions: any[]): string => {
  if (!transactions || transactions.length === 0) {
    return '';
  }

  // Define headers based on transaction properties
  const headers = [
    'ID',
    'Date',
    'Description',
    'Amount',
    'Type',
    'Category ID',
    'Payee',
    'Status'
  ];

  // Create CSV content
  const csvRows = [];
  
  // Add headers
  csvRows.push(headers.join(','));
  
  // Add data rows
  for (const transaction of transactions) {
    const row = [
      transaction.id,
      new Date(transaction.date).toISOString().split('T')[0], // Format date as YYYY-MM-DD
      `"${(transaction.description || '').replace(/"/g, '""')}"`, // Escape quotes in description
      transaction.amount,
      transaction.type,
      transaction.categoryId,
      `"${(transaction.payee || '').replace(/"/g, '""')}"`, // Escape quotes in payee
      transaction.status
    ];
    
    csvRows.push(row.join(','));
  }
  
  // Join rows with newlines
  return csvRows.join('\n');
};

/**
 * Download transactions as a CSV file
 * @param transactions Array of transaction objects
 * @param filename Optional filename (default: 'transactions.csv')
 */
export const downloadTransactionsCSV = (
  transactions: any[],
  filename: string = 'transactions.csv'
): void => {
  if (!transactions || transactions.length === 0) {
    return;
  }

  const csvContent = convertTransactionsToCSV(transactions);
  
  // Create a Blob from the CSV content
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  
  // Create a temporary URL for the Blob
  const url = URL.createObjectURL(blob);
  
  // Create a temporary link element
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  
  // Append the link to the body (required for Firefox)
  document.body.appendChild(link);
  
  // Trigger the download
  link.click();
  
  // Clean up: remove the link and revoke the URL
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Parse a CSV file content into an array of transaction objects
 * @param csvContent CSV content as string
 * @returns Array of transaction objects
 */
export const parseCSVToTransactions = (csvContent: string): any[] => {
  if (!csvContent) {
    return [];
  }
  
  // Split by lines
  const lines = csvContent.split('\n');
  
  // Extract headers and remove them from lines
  const headers = lines[0].split(',');
  const rows = lines.slice(1);
  
  // Parse each row
  const transactions = rows.map(row => {
    // Handle special case when row is empty
    if (!row.trim()) {
      return null;
    }
    
    // Special parsing to handle quoted fields (which might contain commas)
    const values: string[] = [];
    let currentValue = '';
    let insideQuotes = false;
    
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      
      if (char === '"') {
        insideQuotes = !insideQuotes;
      } else if (char === ',' && !insideQuotes) {
        values.push(currentValue);
        currentValue = '';
      } else {
        currentValue += char;
      }
    }
    
    // Add the last value
    values.push(currentValue);
    
    // Create transaction object
    const transaction: Record<string, any> = {};
    
    headers.forEach((header, index) => {
      const value = values[index] || '';
      
      // Strip quotes from string values
      if (typeof value === 'string' && value.startsWith('"') && value.endsWith('"')) {
        transaction[header] = value.slice(1, -1);
      } else {
        transaction[header] = value;
      }
    });
    
    return transaction;
  }).filter(t => t !== null); // Remove null entries
  
  return transactions;
};

/**
 * Handle file upload for CSV import
 * @param file The uploaded file
 * @returns Promise that resolves to an array of transaction objects
 */
export const handleCSVFileUpload = (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file provided'));
      return;
    }
    
    if (!file.name.endsWith('.csv')) {
      reject(new Error('File must be in CSV format'));
      return;
    }
    
    const reader = new FileReader();
    
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const transactions = parseCSVToTransactions(content);
        resolve(transactions);
      } catch (error) {
        reject(new Error('Failed to parse CSV file'));
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsText(file);
  });
};
