import React, { useState } from 'react';
import { Calendar, Clock } from 'lucide-react';

interface TimeSlot {
  id: string;
  label: string;
}

export default function DateTimeSelector(): JSX.Element {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const timeSlots: TimeSlot[] = [
    { id: '3', label: '11:00 AM - 12:00 PM' },
    { id: '4', label: '11:30 AM - 12:30 PM' },
    { id: '5', label: '12:00 PM - 01:00 PM' },
    { id: '6', label: '01:00 PM - 02:00 PM' },
    { id: '7', label: '02:00 PM - 03:00 PM' },
    { id: '8', label: '03:00 PM - 04:00 PM' },
    { id: '9', label: '04:00 PM - 05:00 PM' },
    { id: '10', label: '05:00 PM - 06:00 PM' }
  ];

  const daysInMonth = (date: Date): (Date | null)[] => {
    const year: number = date.getFullYear();
    const month: number = date.getMonth();
    const firstDay: Date = new Date(year, month, 1);
    const lastDay: Date = new Date(year, month + 1, 0);
    const daysArray: (Date | null)[] = [];
    
    // Add empty cells for days before month starts
    const firstDayOfWeek: number = firstDay.getDay();
    for (let i = 0; i < firstDayOfWeek; i++) {
      daysArray.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      daysArray.push(new Date(year, month, day));
    }
    
    return daysArray;
  };

  const handleDateSelect = (date: Date | null): void => {
    if (date) {
      setSelectedDate(date.toISOString().split('T')[0]);
    }
  };

  const handlePrevMonth = (): void => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const handleNextMonth = (): void => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const handleConfirm = (): void => {
    if (selectedDate && selectedTime) {
      alert(`Interview scheduled for ${selectedDate} at ${selectedTime}`);
    }
  };

  const handleClear = (): void => {
    setSelectedDate('');
    setSelectedTime('');
  };

  const monthNames: string[] = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  
  const dayNames: string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const days: (Date | null)[] = daysInMonth(currentMonth);
  const today: string = new Date().toISOString().split('T')[0];

  const formatSelectedDate = (): string => {
    return new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-1">Schedule Interview</h2>
            <p className="text-sm text-gray-500">Select date and time slot for the interview</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Calendar Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <Calendar className="inline w-4 h-4 mr-1" />
                Select Date
              </label>
              
              <div className="border border-gray-200 rounded-lg p-4">
                {/* Calendar Header */}
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={handlePrevMonth}
                    className="p-1 hover:bg-gray-100 rounded"
                    aria-label="Previous month"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  
                  <div className="font-semibold text-gray-900">
                    {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                  </div>
                  
                  <button
                    onClick={handleNextMonth}
                    className="p-1 hover:bg-gray-100 rounded"
                    aria-label="Next month"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                {/* Day Names */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {dayNames.map((day: string) => (
                    <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-1">
                  {days.map((date: Date | null, index: number) => {
                    if (!date) {
                      return <div key={`empty-${index}`} className="aspect-square" />;
                    }
                    
                    const dateStr: string = date.toISOString().split('T')[0];
                    const isSelected: boolean = dateStr === selectedDate;
                    const isToday: boolean = dateStr === today;
                    const isPast: boolean = dateStr < today;
                    
                    return (
                      <button
                        key={dateStr}
                        onClick={() => !isPast && handleDateSelect(date)}
                        disabled={isPast}
                        className={`aspect-square flex items-center justify-center text-sm rounded-lg transition-colors
                          ${isPast ? 'text-gray-300 cursor-not-allowed' : 'hover:bg-blue-50'}
                          ${isSelected ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}
                          ${isToday && !isSelected ? 'border-2 border-blue-600 text-blue-600' : ''}
                        `}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedDate && (
                <div className="mt-3 text-sm text-gray-600">
                  Selected: <span className="font-medium">{formatSelectedDate()}</span>
                </div>
              )}
            </div>

            {/* Time Slots Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <Clock className="inline w-4 h-4 mr-1" />
                Select Time Slot
              </label>
              
              <div className="border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto">
                <div className="space-y-2">
                  {timeSlots.map((slot: TimeSlot) => (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedTime(slot.label)}
                      disabled={!selectedDate}
                      className={`w-full text-left px-4 py-3 rounded-lg border transition-all
                        ${!selectedDate ? 'bg-gray-50 text-gray-400 cursor-not-allowed border-gray-200' : ''}
                        ${selectedTime === slot.label 
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                          : 'bg-white hover:bg-blue-50 hover:border-blue-300 border-gray-200'
                        }
                      `}
                    >
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        <span className="font-medium">{slot.label}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {!selectedDate && (
                <p className="mt-3 text-sm text-amber-600">
                  Please select a date first
                </p>
              )}
            </div>
          </div>

          {/* Summary and Action Buttons */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            {selectedDate && selectedTime && (
              <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-700">
                  <span className="font-semibold">Interview scheduled for:</span>
                  <br />
                  {formatSelectedDate()} at {selectedTime}
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={handleConfirm}
                disabled={!selectedDate || !selectedTime}
                className={`flex-1 py-3 px-6 rounded-lg font-medium transition-colors
                  ${selectedDate && selectedTime
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }
                `}
              >
                Confirm Schedule
              </button>
              
              <button
                onClick={handleClear}
                className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}