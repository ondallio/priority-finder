import React from 'react';

interface V2LayoutProps {
    children: React.ReactNode;
}

export default function V2Layout({ children }: V2LayoutProps) {
    return (
        <div className="v2-wrapper min-h-screen p-8 md:p-12 lg:p-24 transition-colors duration-500">
            <div className="max-w-3xl mx-auto space-y-12">
                {children}
            </div>
        </div>
    );
}
