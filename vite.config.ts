import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig(() => {
    return {
        plugins: [react(), tailwindcss()],
        resolve: {
            alias: {
                "@": path.resolve(__dirname, "./src"),
            },
        },
        build: {
            rollupOptions: {
                output: {
                    /**
                     * Split the heaviest third-party libraries into their own chunks so the
                     * initial download stays small and vendor code can be cached
                     * independently of app code.
                     */
                    manualChunks: {
                        "vendor-pdf": ["jspdf", "jspdf-autotable"],
                        "vendor-xlsx": ["xlsx"],
                        "vendor-editor": ["jodit", "jodit-react"],
                        // lightgallery is imported through its "react" subpath.
                        "vendor-gallery": ["lightgallery/react", "lightgallery/plugins/thumbnail", "lightgallery/plugins/zoom"],
                        "vendor-charts": ["chart.js", "react-chartjs-2"],
                    },
                },
            },
        },
    };
});
