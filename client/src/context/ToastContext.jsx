import React, { createContext, useContext } from "react";
import toast, { Toaster } from "react-hot-toast";

const ToastContext = createContext(toast);

export const ToastProvider = ({ children }) => {
    return (
        <ToastContext.Provider value={toast}>
            {children}
            <Toaster position="top-right" reverseOrder={false} />
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    return useContext(ToastContext);
};

