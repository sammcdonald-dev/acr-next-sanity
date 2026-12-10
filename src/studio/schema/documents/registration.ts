import { UsersIcon } from '@sanity/icons';
import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'registration',
  title: 'Registrations',
  type: 'document',
  icon: UsersIcon,
  fields: [
    defineField({
      name: 'studentFirstName',
      title: 'Student First Name',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'studentLastName',
      title: 'Student Last Name',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'studentEmail',
      title: 'Student Email',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'studentPhone',
      title: 'Student Phone',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'studentAge',
      title: 'Student Age',
      type: 'number',
      readOnly: true,
    }),
    defineField({
      name: 'parentFirstName',
      title: 'Parent / Guardian First Name',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'parentLastName',
      title: 'Parent / Guardian Last Name',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'parentEmail',
      title: 'Parent / Guardian Email',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'parentPhone',
      title: 'Parent / Guardian Phone',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'product',
      title: 'Product',
      type: 'reference',
      to: [{ type: 'product' }],
      readOnly: true,
    }),
    defineField({
      name: 'term',
      title: 'Term',
      type: 'string',
      description: 'The product’s term when this family registered.',
      readOnly: true,
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      options: {
        list: [
          { title: 'Pending payment', value: 'pending' },
          { title: 'Confirmed', value: 'confirmed' },
          { title: 'Cancelled', value: 'cancelled' },
        ],
        layout: 'radio',
      },
      initialValue: 'pending',
    }),
    defineField({
      name: 'stripeSessionId',
      title: 'Stripe Session ID',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'stripeCustomerId',
      title: 'Stripe Customer ID',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'stripeSubscriptionId',
      title: 'Stripe Subscription ID',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'subscriptionStatus',
      title: 'Subscription Status',
      type: 'string',
      description: 'Only populated for monthly subscription programs.',
      options: {
        list: [
          { title: 'Active', value: 'active' },
          { title: 'Past Due', value: 'past_due' },
          { title: 'Canceled', value: 'canceled' },
        ],
        layout: 'radio',
      },
      readOnly: true,
    }),
    defineField({
      name: 'submittedAt',
      title: 'Submitted At',
      type: 'datetime',
      readOnly: true,
    }),
  ],
  preview: {
    select: {
      first: 'studentFirstName',
      last: 'studentLastName',
      product: 'product.name',
      term: 'term',
      status: 'status',
    },
    prepare({ first, last, product, term, status }) {
      const statusEmoji =
        status === 'confirmed' ? '✓' : status === 'cancelled' ? '✗' : '…';
      const productLabel = [product ?? 'No product', term]
        .filter(Boolean)
        .join(', ');
      return {
        title: `${first ?? ''} ${last ?? ''}`.trim() || 'Unknown',
        subtitle: `${productLabel} — ${statusEmoji} ${status}`,
        media: UsersIcon,
      };
    },
  },
});
