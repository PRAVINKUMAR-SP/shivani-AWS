import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Code,
  Server,
  Database,
  Monitor,
  FileCode2,
  Blocks,
  ArrowLeft,
} from 'lucide-react-native';
import { ASSESSMENT_CATEGORIES } from '../../data/assessments';
import { AssessmentCategory } from '../../types/models';
import { apiClient } from '../../config/api';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppHeader } from '../../components/AppHeader';
import { PrimaryButton } from '../../components/FormPrimitives';
import { emitDataSync } from '../../utils/dataSync';

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; color?: string }>> = {
  frontend: Monitor,
  backend: Server,
  java_fullstack: Code,
  python_fullstack: FileCode2,
  react: Blocks,
  mern: Database,
};

export const SkillTestScreen: React.FC<{
  onOpenAuth: (role?: 'SEEKER' | 'EMPLOYER') => void;
  showBack?: boolean;
}> = ({ onOpenAuth, showBack = false }) => {
  const { isDark, colors } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const navigation = useNavigation();

  const [selectedCategory, setSelectedCategory] = useState<AssessmentCategory | null>(null);
  const [testStarted, setTestStarted] = useState(false);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [testFinished, setTestFinished] = useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);

  useEffect(() => {
    if (user) {
      apiClient
        .get<{ completed?: boolean }>('/api/test/status')
        .then((res) => setAlreadyCompleted(Boolean(res.data?.completed)))
        .catch(() => {});
    }
  }, [user, testFinished]);

  const handleNextQuestion = useCallback(
    async (selectedIndex: number | null) => {
      if (!selectedCategory) {
        return;
      }
      const currentQ = selectedCategory.qBank[currentQIndex];
      const isCorrect = selectedIndex === currentQ.ans;
      const nextScore = isCorrect ? score + 1 : score;
      if (isCorrect) {
        setScore(nextScore);
      }

      if (currentQIndex < selectedCategory.qBank.length - 1) {
        setCurrentQIndex((prev) => prev + 1);
        setTimeLeft(20);
      } else {
        try {
          await apiClient.post('/api/test/submit', {
            score: nextScore,
            totalQuestions: selectedCategory.qBank.length,
            testTitle: selectedCategory.title,
          });
          setAlreadyCompleted(true);
          emitDataSync('tests', 'profile', 'notifications');
          toast.success(`${selectedCategory.title} assessment submitted!`);
        } catch {
          toast.error('Failed to save your assessment result. Please try again.');
        } finally {
          setTestFinished(true);
        }
      }
    },
    [selectedCategory, currentQIndex, score, toast]
  );

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    if (testStarted && !testFinished && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (testStarted && !testFinished && timeLeft === 0) {
      handleNextQuestion(null);
    }
    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [testStarted, testFinished, timeLeft, handleNextQuestion]);

  const startTest = (cat: AssessmentCategory) => {
    if (!user) {
      toast.info('Please sign in to start a skill assessment');
      onOpenAuth('SEEKER');
      return;
    }
    setSelectedCategory(cat);
    setTestStarted(true);
    setCurrentQIndex(0);
    setScore(0);
    setTimeLeft(20);
    setTestFinished(false);
    toast.info(`Started ${cat.title} assessment`);
  };

  if (!user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <AppHeader
          title="Skill Assessments"
          showBack={showBack}
          onBack={() => navigation.goBack()}
          onPressSignIn={() => onOpenAuth()}
        />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View
            style={[
              styles.authPromptCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.warnCircle, { backgroundColor: colors.warningSoft }]}>
              <AlertCircle size={32} color={colors.warning} />
            </View>
            <Text style={[styles.promptTitle, { color: colors.text }]}>Skill Assessments</Text>
            <Text style={[styles.promptDesc, { color: colors.textMuted }]}>
              Sign in to take a 20-question domain assessment and showcase verified scores on your profile.
            </Text>
            <PrimaryButton title="Sign In to Continue" onPress={() => onOpenAuth('SEEKER')} />
          </View>

          <Text style={[styles.trackHeader, { color: colors.textMuted }]}>
            AVAILABLE ASSESSMENT TRACKS (6)
          </Text>
          {ASSESSMENT_CATEGORIES.map((cat) => {
            const Icon = ICON_MAP[cat.id] || Code;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => startTest(cat)}
                style={[
                  styles.trackPreviewCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View
                  style={[
                    styles.catIconBox,
                    { backgroundColor: isDark ? cat.bgDark : cat.bgLight },
                  ]}
                >
                  <Icon size={22} color={cat.color} />
                </View>
                <View style={styles.trackPreviewBody}>
                  <Text style={[styles.catTitle, { color: colors.text }]}>{cat.title}</Text>
                  <Text style={[styles.catSub, { color: colors.textMuted }]}>
                    20 Questions • 20s per Question
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  }

  if (testFinished && selectedCategory) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <AppHeader title="Assessment Complete" />
        <View style={styles.centeredWrap}>
          <View
            style={[
              styles.authPromptCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.warnCircle, { backgroundColor: colors.successSoft }]}>
              <CheckCircle2 size={38} color={colors.success} />
            </View>
            <Text style={[styles.promptTitle, { color: colors.text }]}>Test Completed!</Text>
            <Text style={[styles.promptDesc, { color: colors.textMuted }]}>
              You have successfully completed the {selectedCategory.title} Assessment. Your results have been securely recorded and submitted to Shivani Technologies.
            </Text>
            <View style={styles.doneBtns}>
              <PrimaryButton
                title="Take Another Test"
                variant="secondary"
                onPress={() => setTestStarted(false)}
              />
              {showBack ? (
                <PrimaryButton title="Back to Dashboard" onPress={() => navigation.goBack()} />
              ) : null}
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (testStarted && selectedCategory) {
    const currentQ = selectedCategory.qBank[currentQIndex];
    const progressPct = ((currentQIndex + 1) / selectedCategory.qBank.length) * 100;

    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <AppHeader title={selectedCategory.title} />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity
            onPress={() => {
              setTestStarted(false);
              setSelectedCategory(null);
              toast.info('Assessment exited');
            }}
            style={styles.exitBtn}
          >
            <ArrowLeft size={16} color={colors.textSecondary} />
            <Text style={[styles.exitText, { color: colors.textSecondary }]}>Exit Assessment</Text>
          </TouchableOpacity>

          <View style={styles.quizTopRow}>
            <View style={styles.quizHeaderLeft}>
              <Text style={[styles.quizTitle, { color: colors.text }]}>
                {selectedCategory.title}
              </Text>
              <Text style={[styles.quizProgressText, { color: colors.textMuted }]}>
                Question {currentQIndex + 1} of {selectedCategory.qBank.length}
              </Text>
            </View>

            <View
              style={[
                styles.timerPill,
                {
                  backgroundColor: timeLeft <= 5 ? colors.dangerSoft : colors.primarySoft,
                },
              ]}
            >
              <Clock size={16} color={timeLeft <= 5 ? colors.danger : colors.primary} />
              <Text
                style={[
                  styles.timerText,
                  { color: timeLeft <= 5 ? colors.danger : colors.primaryText },
                ]}
              >
                00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
              </Text>
            </View>
          </View>

          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.progressFill,
                { backgroundColor: colors.primary, width: `${progressPct}%` },
              ]}
            />
          </View>

          <View
            style={[
              styles.questionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.questionText, { color: colors.text }]}>{currentQ.q}</Text>

            <View style={styles.optionsList}>
              {currentQ.options.map((opt, idx) => (
                <TouchableOpacity
                  key={`${currentQIndex}-${idx}`}
                  activeOpacity={0.8}
                  onPress={() => handleNextQuestion(idx)}
                  style={[
                    styles.optionBtn,
                    { backgroundColor: colors.cardMuted, borderColor: colors.border },
                  ]}
                >
                  <View style={[styles.optionLetter, { backgroundColor: colors.surfaceAlt }]}>
                    <Text style={[styles.optionLetterText, { color: colors.textSecondary }]}>
                      {String.fromCharCode(65 + idx)}
                    </Text>
                  </View>
                  <Text style={[styles.optionLabel, { color: colors.text }]}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Skill Assessments"
        showBack={showBack}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerBlock}>
          <Text style={[styles.mainTitle, { color: colors.text }]}>Skill Assessments</Text>
          <Text style={[styles.mainSub, { color: colors.textMuted }]}>
            Select a specialized 20-question domain test to validate your expertise.
          </Text>
          {alreadyCompleted ? (
            <View
              style={[
                styles.completedPill,
                { backgroundColor: colors.successSoft, borderColor: colors.successBorder },
              ]}
            >
              <CheckCircle2 size={15} color={colors.success} />
              <Text style={[styles.completedText, { color: colors.success }]}>
                You have completed an assessment! Retake anytime.
              </Text>
            </View>
          ) : null}
        </View>

        {ASSESSMENT_CATEGORIES.map((cat) => {
          const Icon = ICON_MAP[cat.id] || Code;
          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.85}
              onPress={() => startTest(cat)}
              style={[
                styles.categoryCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderTopColor: colors.primary,
                },
              ]}
            >
              <View
                style={[
                  styles.catIconLarge,
                  { backgroundColor: isDark ? cat.bgDark : cat.bgLight },
                ]}
              >
                <Icon size={28} color={cat.color} />
              </View>
              <Text style={[styles.catCardTitle, { color: colors.text }]}>{cat.title}</Text>
              <Text style={[styles.catCardMeta, { color: colors.textMuted }]}>
                20 Questions • 20s per Question
              </Text>
              <View style={[styles.startBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                <Text style={[styles.startBtnText, { color: colors.text }]}>Start Assessment</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  centeredWrap: { flex: 1, justifyContent: 'center', padding: 16 },
  authPromptCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  warnCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  promptTitle: { fontSize: 22, fontWeight: '800', marginBottom: 8, textAlign: 'center' },
  promptDesc: { fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 18 },
  doneBtns: { width: '100%', gap: 10 },
  trackHeader: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginBottom: 10 },
  trackPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  catIconBox: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  trackPreviewBody: { flex: 1 },
  catTitle: { fontSize: 15.5, fontWeight: '700' },
  catSub: { fontSize: 12.5, marginTop: 2 },
  headerBlock: { marginBottom: 16 },
  mainTitle: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  mainSub: { fontSize: 13.5, lineHeight: 19 },
  completedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
  },
  completedText: { fontSize: 12.5, fontWeight: '700' },
  categoryCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 4,
    padding: 18,
    alignItems: 'center',
    marginBottom: 14,
  },
  catIconLarge: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  catCardTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  catCardMeta: { fontSize: 13, marginBottom: 14 },
  startBtn: {
    width: '100%',
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: { fontSize: 14, fontWeight: '700' },
  exitBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  exitText: { fontSize: 14, fontWeight: '600' },
  quizTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  quizHeaderLeft: { flex: 1, marginRight: 10 },
  quizTitle: { fontSize: 18, fontWeight: '800' },
  quizProgressText: { fontSize: 13, fontWeight: '500', marginTop: 2 },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  timerText: { fontSize: 14, fontWeight: '800' },
  progressTrack: { height: 7, borderRadius: 4, overflow: 'hidden', marginBottom: 16 },
  progressFill: { height: '100%', borderRadius: 4 },
  questionCard: { borderRadius: 20, borderWidth: 1, padding: 18 },
  questionText: { fontSize: 18, fontWeight: '700', lineHeight: 25, marginBottom: 18 },
  optionsList: { gap: 10 },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    minHeight: 54,
  },
  optionLetter: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterText: { fontSize: 13, fontWeight: '800' },
  optionLabel: { flex: 1, fontSize: 14.5, fontWeight: '500', lineHeight: 20 },
});
