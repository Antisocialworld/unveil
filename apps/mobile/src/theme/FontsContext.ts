import { createContext, useContext } from 'react';

export const FontsContext = createContext(false);

export const useFontsReady = (): boolean => useContext(FontsContext);
