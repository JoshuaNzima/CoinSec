import React from 'react';
import ActiveGuardDirectory from './ActiveGuardDirectory';
import InactiveGuardDirectory from './InactiveGuardDirectory';
import type { GuardDirectoryListsProps } from './GuardDirectoryLists.types';

export default function GuardDirectoryLists(props: GuardDirectoryListsProps) {
  return (
    <>
      <ActiveGuardDirectory {...props} />
      <InactiveGuardDirectory {...props} />
    </>
  );
}
