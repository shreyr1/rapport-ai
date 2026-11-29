import React, { createContext, useContext } from "react";
import toast, { Toaster, ToastBar } from "react-hot-toast";

const ToastContext = createContext(toast);

export const ToastProvider = ({ children }) => {
    return (
        <ToastContext.Provider value={toast}>
            {children}
            <Toaster
                position="top-right"
                reverseOrder={false}
                toastOptions={{
                    duration: 3500,
                    style: {
                        background:
                            "linear-gradient(135deg, #D5EFF4 0%, #F5FCFD 28%, #FFFFFF 54%, #FDF7F9 78%, #F8DCE4 100%)",
                        color: "#000000",
                        fontWeight: 600,
                        fontSize: "13px",
                        fontFamily: '"Plus Jakarta Sans", sans-serif',
                        border: "1px solid rgba(255, 255, 255, 0.85)",
                        borderRadius: "12px",
                        padding: "12px 16px",
                        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.28)",
                    },
                    success: {
                        iconTheme: {
                            primary: "#000000",
                            secondary: "#FFFFFF",
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: "#E11D48",
                            secondary: "#FFFFFF",
                        },
                    },
                }}
            >
                {(t) => (
                    <ToastBar
                        toast={t}
                        style={{
                            ...t.style,
                            animation: t.visible
                                ? "toast-slide-in-rtl 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards"
                                : "toast-slide-out-ltr 0.25s ease-in forwards",
                        }}
                    />
                )}
            </Toaster>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    return useContext(ToastContext);
};
