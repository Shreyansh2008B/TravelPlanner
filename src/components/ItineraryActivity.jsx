import React from 'react';
import { Check, Edit, Trash } from 'lucide-react';

export const ItineraryActivity = ({activity, onDelete, onEdit, onToggle}) => {
  const categoryColors = {
    Sightseeing: 'bg-green-100 text-green-800',
    Food: 'bg-orange-100 text-orange-800',
    Shopping: 'bg-purple-100 text-purple-800',
    Adventure: 'bg-red-100 text-red-800',
    Transport: 'bg-blue-100 text-blue-800',
    Hotel: 'bg-yellow-100 text-yellow-800',
    Other: 'bg-gray-100 text-gray-800',
  };

  const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    const h = Number(hours);
    const period = h >= 12 ? 'PM' : 'AM';
    const formattedH = h % 12 || 12;
    return h + ':' + minutes + ' ' + period;
  };

  return (
    <div className='rounded-lg border border-border bg-card p-4 flex items-start gap-3'>
      <span className={(categoryColors[activity.category] || 'bg-gray-100 text-gray-800') + ' text-xs font-medium px-2 py-0.5 rounded'}>
        {activity.category}
      </span>
      <div className='flex-1 min-w-0'>
        <h4 className='font-medium truncate'>{activity.title}</h4>
        {activity.location && (
          <p className='text-xs text-muted-foreground line-clamp-1'>{activity.location}</p>
        )}
      </div>
      <div className='text-xs text-muted-foreground'>
        {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
      </div>
      <div className='flex gap-2'>
        <button onClick={() => onToggle && onToggle(activity.id)} className='rounded bg-muted/50 p-1.5 hover:bg-muted/80 transition-colors'>
          <Check className='h-3 w-3' />
        </button>
        <button onClick={() => onEdit && onEdit(activity.id)} className='rounded bg-muted/50 p-1.5 hover:bg-muted/80 transition-colors'>
          <Edit className='h-3 w-3' />
        </button>
        <button onClick={() => onDelete && onDelete(activity.id)} className='rounded bg-red-50 p-1.5 hover:bg-red-100 transition-colors'>
          <Trash className='h-3 w-3' />
        </button>
      </div>
    </div>
  );
};
