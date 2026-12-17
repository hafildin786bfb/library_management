import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { libraryService } from '../services/libraryService.js';
import { useAuth } from './AuthContext.jsx';

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState({ books: [], members: [], loans: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const next = await libraryService.fetchAll();
      setData(next);
    } catch (err) {
      setError(err.message || 'Unable to load library records.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refresh();
    } else {
      setData({ books: [], members: [], loans: [] });
    }
  }, [isAuthenticated, refresh]);

  async function saveBook(payload) {
    const next = await libraryService.saveBook(payload);
    setData(next);
  }

  async function deleteBook(bookId) {
    const next = await libraryService.deleteBook(bookId);
    setData(next);
  }

  async function saveMember(payload) {
    const next = await libraryService.saveMember(payload);
    setData(next);
  }

  async function issueBook(payload) {
    const next = await libraryService.issueBook(payload);
    setData(next);
  }

  async function returnLoan(loanId) {
    const next = await libraryService.returnLoan(loanId);
    setData(next);
  }

  async function renewLoan(loanId, extraDays) {
    const next = await libraryService.renewLoan(loanId, extraDays);
    setData(next);
  }

  function resetDemoData() {
    const next = libraryService.resetDemoData();
    setData(next);
  }

  return (
    <LibraryContext.Provider
      value={{
        books: data.books,
        members: data.members,
        loans: data.loans,
        isLoading,
        error,
        refresh,
        saveBook,
        deleteBook,
        saveMember,
        issueBook,
        returnLoan,
        renewLoan,
        resetDemoData,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used inside LibraryProvider');
  }
  return context;
}
