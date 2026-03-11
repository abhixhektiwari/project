import { useNotification } from '../../context/NotificationContext';
import { CheckCircle, Info, AlertTriangle, XCircle, X } from 'lucide-react';

export default function NotificationContainer() {
    const { notifications, removeNotification } = useNotification();

    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
            {notifications.map((notif) => {

                let Icon = Info;
                let colorClasses = 'bg-blue-50 border-blue-200 text-blue-800';
                let iconColor = 'text-blue-500';

                switch (notif.type) {
                    case 'success':
                        Icon = CheckCircle;
                        colorClasses = 'bg-green-50 border-green-200 text-green-800';
                        iconColor = 'text-green-500';
                        break;
                    case 'warning':
                        Icon = AlertTriangle;
                        colorClasses = 'bg-yellow-50 border-yellow-200 text-yellow-800';
                        iconColor = 'text-yellow-500';
                        break;
                    case 'error':
                        Icon = XCircle;
                        colorClasses = 'bg-red-50 border-red-200 text-red-800';
                        iconColor = 'text-red-500';
                        break;
                }

                return (
                    <div
                        key={notif.id}
                        className={`pointer-events-auto flex items-start w-80 p-4 rounded-lg border shadow-lg animate-fade-in-up ${colorClasses}`}
                    >
                        <Icon className={`h-5 w-5 mr-3 shrink-0 mt-0.5 ${iconColor}`} />
                        <div className="flex-1">
                            <h4 className="font-semibold text-sm">{notif.title}</h4>
                            <p className="text-sm mt-1 opacity-90">{notif.message}</p>
                        </div>
                        <button
                            onClick={() => removeNotification(notif.id)}
                            className="ml-4 truncate text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
