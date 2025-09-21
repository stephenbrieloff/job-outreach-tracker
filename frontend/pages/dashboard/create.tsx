import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useForm, Controller } from 'react-hook-form';
import { useMutation, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';
import { 
  SparklesIcon, 
  ArrowLeftIcon,
} from '@heroicons/react/24/outline';

import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ProtectedRoute } from '../../components/layout/ProtectedRoute';
import { outreachApi, aiApi } from '../../lib/api';
import type { 
  CreateOutreachRequest, 
  ActivityType, 
  ActivityPurpose, 
  CommunicationMedium, 
  ResponseRequired 
} from '../../types';

const activityTypes: ActivityType[] = [
  'Job Application',
  'Phone Screen',
  'Hiring Manager Interview',
  'Loop Interview',
  'Job Offer',
  'Networking Chat',
  'Networking Outreach',
  'Follow-up 1',
  'Follow-up 2',
  'Follow-up 3',
];

const activityPurposes: ActivityPurpose[] = [
  'Posted Role',
  'Personal Network',
  'Target Company',
  'Cold Outreach',
  'Future Networking',
];

const communicationMediums: CommunicationMedium[] = [
  'LinkedIn Message',
  'LinkedIn Connection Request',
  'Email',
  'Video Chat',
];

interface FormData extends CreateOutreachRequest {
  tags_input: string;
}

function CreateOutreach() {
  const [isGeneratingMessage, setIsGeneratingMessage] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    defaultValues: {
      activity_purpose: [],
      did_they_respond: false,
      is_response_required: 'No',
      tags: [],
    },
  });

  const watchedCompany = watch('company');
  const watchedJobTitle = watch('job_title');
  const watchedContactPerson = watch('contact_person');
  const watchedCommunicationMedium = watch('communication_medium');

  // Create outreach entry mutation
  const createMutation = useMutation(outreachApi.createEntry, {
    onSuccess: () => {
      queryClient.invalidateQueries('dashboard-summary');
      queryClient.invalidateQueries('outreach-entries');
      toast.success('Outreach entry created successfully!');
      router.push('/dashboard');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create entry');
    },
  });

  // AI message generation mutation
  const generateMessageMutation = useMutation(aiApi.generateMessage, {
    onSuccess: (data) => {
      setValue('last_message_sent', data.generated_message);
      toast.success('Message generated successfully!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to generate message');
    },
  });

  const onSubmit = async (data: FormData) => {
    // Process tags
    const tags = data.tags_input
      ? data.tags_input.split(',').map(tag => tag.trim()).filter(Boolean)
      : [];

    // Remove tags_input from the data and add processed tags
    const { tags_input, ...submitData } = data;
    const finalData = { ...submitData, tags };

    await createMutation.mutateAsync(finalData);
  };

  const handleGenerateMessage = async () => {
    if (!watchedCompany) {
      toast.error('Please enter a company name first');
      return;
    }

    setIsGeneratingMessage(true);
    try {
      await generateMessageMutation.mutateAsync({
        message_type: 'initial_outreach',
        context: {
          company: watchedCompany,
          job_title: watchedJobTitle,
          contact_person: watchedContactPerson,
          communication_medium: watchedCommunicationMedium,
          user_background: 'Experienced professional', // Could be fetched from user profile
        },
      });
    } finally {
      setIsGeneratingMessage(false);
    }
  };

  return (
    <>
      <Head>
        <title>Add Outreach Entry - Job Outreach Tracker</title>
        <meta name="description" content="Create a new outreach entry" />
      </Head>

      <div className="p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <button
              onClick={() => router.back()}
              className="mr-4 p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </button>
            <h1 className="text-3xl font-bold text-gray-900">Add Outreach Entry</h1>
          </div>
          <p className="text-sm text-gray-500">
            Track a new job application, networking outreach, or follow-up
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="max-w-3xl">
          <div className="card">
            <div className="card-body space-y-6">
              {/* Basic Information */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="name" className="label">
                      Entry Name *
                    </label>
                    <input
                      {...register('name', { required: 'Entry name is required' })}
                      type="text"
                      id="name"
                      className={`input ${errors.name ? 'input-error' : ''}`}
                      placeholder="e.g. Senior Software Engineer Application"
                    />
                    {errors.name && (
                      <p className="mt-1 text-sm text-danger-600">{errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="company" className="label">
                      Company *
                    </label>
                    <input
                      {...register('company', { required: 'Company is required' })}
                      type="text"
                      id="company"
                      className={`input ${errors.company ? 'input-error' : ''}`}
                      placeholder="e.g. Tech Corp Inc"
                    />
                    {errors.company && (
                      <p className="mt-1 text-sm text-danger-600">{errors.company.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="job_title" className="label">
                      Job Title
                    </label>
                    <input
                      {...register('job_title')}
                      type="text"
                      id="job_title"
                      className="input"
                      placeholder="e.g. Senior Software Engineer"
                    />
                  </div>

                  <div>
                    <label htmlFor="activity_type" className="label">
                      Activity Type *
                    </label>
                    <select
                      {...register('activity_type', { required: 'Activity type is required' })}
                      id="activity_type"
                      className={`input ${errors.activity_type ? 'input-error' : ''}`}
                    >
                      <option value="">Select activity type</option>
                      {activityTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {errors.activity_type && (
                      <p className="mt-1 text-sm text-danger-600">{errors.activity_type.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="date" className="label">
                      Date *
                    </label>
                    <input
                      {...register('date', { required: 'Date is required' })}
                      type="date"
                      id="date"
                      className={`input ${errors.date ? 'input-error' : ''}`}
                    />
                    {errors.date && (
                      <p className="mt-1 text-sm text-danger-600">{errors.date.message}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Messages and Follow-up */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Messages & Follow-up</h3>
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label htmlFor="last_message_sent" className="label">
                        Last Message Sent
                      </label>
                      <button
                        type="button"
                        onClick={handleGenerateMessage}
                        disabled={isGeneratingMessage || !watchedCompany}
                        className="btn-secondary text-xs inline-flex items-center"
                      >
                        {isGeneratingMessage ? (
                          <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-1"></div>
                        ) : (
                          <SparklesIcon className="h-3 w-3 mr-1" />
                        )}
                        Generate with AI
                      </button>
                    </div>
                    <textarea
                      {...register('last_message_sent')}
                      id="last_message_sent"
                      rows={4}
                      className="input"
                      placeholder="Copy your message here or generate one with AI..."
                    />
                  </div>

                  <div>
                    <label htmlFor="next_follow_up_date" className="label">
                      Next Follow-up Date
                    </label>
                    <input
                      {...register('next_follow_up_date')}
                      type="date"
                      id="next_follow_up_date"
                      className="input"
                    />
                  </div>
                </div>
              </div>

              {/* Additional Information */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Information</h3>
                <div className="space-y-6">
                  <div>
                    <label htmlFor="notes" className="label">
                      Notes
                    </label>
                    <textarea
                      {...register('notes')}
                      id="notes"
                      rows={3}
                      className="input"
                      placeholder="Add any additional notes, observations, or context..."
                    />
                  </div>

                  <div>
                    <label htmlFor="tags_input" className="label">
                      Tags
                    </label>
                    <input
                      {...register('tags_input')}
                      type="text"
                      id="tags_input"
                      className="input"
                      placeholder="e.g. high-priority, remote-work, follow-up-needed (comma separated)"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Separate tags with commas to help organize your entries
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="card-footer">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary"
                >
                  {isSubmitting ? (
                    <div className="flex items-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Creating...
                    </div>
                  ) : (
                    'Create Entry'
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}

CreateOutreach.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{page}</DashboardLayout>
    </ProtectedRoute>
  );
};

export default CreateOutreach;
