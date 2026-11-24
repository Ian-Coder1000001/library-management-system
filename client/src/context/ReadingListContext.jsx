import { createContext, useContext, useReducer, useState, useEffect } from "react";

const ReadingListContext = createContext();

// A guest and every logged-in user each get their own saved list.
const GUEST_KEY = "readingList_guest";

function keyFor(userId) {
  return userId ? `readingList_user_${userId}` : GUEST_KEY;
}

function loadList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function savedUserId() {
  try {
    return JSON.parse(localStorage.getItem("user"))?.id ?? null;
  } catch {
    return null;
  }
}

function readingListReducer(state, action) {
  switch (action.type) {
    case "ADD_BOOK":
      // a book can only be in the list once
      if (state.some((book) => book.id === action.payload.id)) return state;
      return [...state, action.payload];
    case "REMOVE_BOOK":
      return state.filter((book) => book.id !== action.payload);
    case "CLEAR_LIST":
      return [];
    case "SET_LIST":
      return action.payload;
    default:
      return state;
  }
}

export function ReadingListProvider({ children }) {
  const [listKey, setListKey] = useState(() => keyFor(savedUserId()));
  const [readingList, dispatch] = useReducer(readingListReducer, null, () => loadList(listKey));

  // save the list every time it changes
  useEffect(() => {
    localStorage.setItem(listKey, JSON.stringify(readingList));
  }, [readingList, listKey]);

  // Stretch task: when someone logs in, add the guest's books to their own list
  function mergeGuestList(userId) {
    const userKey = keyFor(userId);
    const guestList = loadList(GUEST_KEY);
    const accountList = loadList(userKey);
    const newBooks = guestList.filter(
      (guestBook) => !accountList.some((book) => book.id === guestBook.id)
    );

    localStorage.removeItem(GUEST_KEY);
    setListKey(userKey);
    dispatch({ type: "SET_LIST", payload: [...accountList, ...newBooks] });
  }

  // when someone logs out we go back to the guest list
  function switchToGuest() {
    setListKey(GUEST_KEY);
    dispatch({ type: "SET_LIST", payload: loadList(GUEST_KEY) });
  }

  return (
    <ReadingListContext.Provider
      value={{ readingList, dispatch, mergeGuestList, switchToGuest }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  return useContext(ReadingListContext);
}