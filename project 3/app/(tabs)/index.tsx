import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { supabase, LessonType } from '@/lib/supabase';
import { Play, Square } from 'lucide-react-native';

const LESSON_TYPES: LessonType[] = ['Electronic drums', 'Training pad', 'Acoustic drums', 'Teacher'];

export default function LogTimeScreen() {
  const [selectedType, setSelectedType] = useState<LessonType>('Electronic drums');
  const [activeSession, setActiveSession] = useState<{ id: string; start_time: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    checkActiveSession();
  }, []);

  useEffect(() => {
    if (!activeSession) return;

    const interval = setInterval(() => {
      const start = new Date(activeSession.start_time).getTime();
      const now = Date.now();
      const elapsed = Math.floor((now - start) / 1000);
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSession]);

  const checkActiveSession = async () => {
    try {
      const { data, error } = await supabase
        .from('lessons')
        .select('*')
        .is('end_time', null)
        .order('start_time', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setActiveSession({ id: data.id, start_time: data.start_time });
        setSelectedType(data.lesson_type);
      }
    } catch (error) {
      console.error('Error checking active session:', error);
    }
  };

  const startSession = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('lessons')
        .insert([
          {
            lesson_type: selectedType,
            start_time: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) throw error;
      setActiveSession({ id: data.id, start_time: data.start_time });
    } catch (error) {
      console.error('Error starting session:', error);
      Alert.alert('Error', 'Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const stopSession = async () => {
    if (!activeSession) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('lessons')
        .update({ end_time: new Date().toISOString() })
        .eq('id', activeSession.id);

      if (error) throw error;
      setActiveSession(null);
      setElapsedTime(0);
    } catch (error) {
      console.error('Error stopping session:', error);
      Alert.alert('Error', 'Failed to stop session');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Lesson Time Tracker</Text>

        <View style={styles.section}>
          <Text style={styles.label}>Select Lesson Type</Text>
          <View style={styles.typeGrid}>
            {LESSON_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  selectedType === type && styles.typeButtonActive,
                  activeSession && styles.typeButtonDisabled,
                ]}
                onPress={() => setSelectedType(type)}
                disabled={!!activeSession}>
                <Text
                  style={[
                    styles.typeButtonText,
                    selectedType === type && styles.typeButtonTextActive,
                  ]}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {activeSession && (
          <View style={styles.activeSessionCard}>
            <Text style={styles.activeSessionLabel}>Active Session</Text>
            <Text style={styles.activeSessionType}>{selectedType}</Text>
            <Text style={styles.timer}>{formatTime(elapsedTime)}</Text>
            <Text style={styles.startedAt}>
              Started at {new Date(activeSession.start_time).toLocaleTimeString()}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.actionButton,
            activeSession ? styles.stopButton : styles.startButton,
            loading && styles.buttonDisabled,
          ]}
          onPress={activeSession ? stopSession : startSession}
          disabled={loading}>
          <View style={styles.buttonContent}>
            {activeSession ? (
              <>
                <Square size={24} color="#FFF" fill="#FFF" />
                <Text style={styles.actionButtonText}>Stop Session</Text>
              </>
            ) : (
              <>
                <Play size={24} color="#FFF" fill="#FFF" />
                <Text style={styles.actionButtonText}>Start Session</Text>
              </>
            )}
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1D1D1F',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 12,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  typeButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E5E5EA',
    minWidth: '47%',
  },
  typeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  typeButtonDisabled: {
    opacity: 0.5,
  },
  typeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1D1D1F',
    textAlign: 'center',
  },
  typeButtonTextActive: {
    color: '#FFF',
  },
  activeSessionCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  activeSessionLabel: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 8,
  },
  activeSessionType: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1D1D1F',
    marginBottom: 16,
  },
  timer: {
    fontSize: 48,
    fontWeight: '700',
    color: '#007AFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  startedAt: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
  actionButton: {
    borderRadius: 16,
    paddingVertical: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  startButton: {
    backgroundColor: '#34C759',
  },
  stopButton: {
    backgroundColor: '#FF3B30',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  actionButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFF',
  },
});
