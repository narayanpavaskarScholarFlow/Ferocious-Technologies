
'use client';
    
import {
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  CollectionReference,
  DocumentReference,
  SetOptions,
  FirestoreError,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { toast } from '@/hooks/use-toast';

/**
 * Institutional Data Sanitization Node
 * Recursively removes 'undefined' properties to prevent Firestore payload crashes.
 */
function sanitize(data: any): any {
  if (Array.isArray(data)) {
    return data.map(item => sanitize(item));
  } else if (data !== null && typeof data === 'object' && data.constructor.name === 'Object') {
    const cleaned: any = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const val = data[key];
        if (val !== undefined) {
          cleaned[key] = sanitize(val);
        }
      }
    }
    return cleaned;
  }
  return data;
}

// CRITICAL: All business writes must be verified via the server response.
// SUCCESS messages are only displayed after backend confirmation.

export function setDocumentNonBlocking(docRef: DocumentReference, data: any, options: SetOptions) {
  setDoc(docRef, sanitize(data), options)
    .then(() => {
       // Optional: Log success for high-fidelity confirmation
    })
    .catch((err: FirestoreError) => {
      if (err.code === 'permission-denied') {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: docRef.path,
            operation: 'write',
            requestResourceData: data,
          })
        );
      } else {
        toast({ variant: "destructive", title: "Protocol Failed", description: `Persistence error: ${err.code}` });
      }
    });
}

export function addDocumentNonBlocking(colRef: CollectionReference, data: any) {
  const promise = addDoc(colRef, sanitize(data))
    .catch((err: FirestoreError) => {
      if (err.code === 'permission-denied') {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: colRef.path,
            operation: 'create',
            requestResourceData: data,
          })
        );
      } else {
        toast({ variant: "destructive", title: "Protocol Failed", description: `Persistence error: ${err.code}` });
      }
    });
  return promise;
}

export function updateDocumentNonBlocking(docRef: DocumentReference, data: any) {
  updateDoc(docRef, sanitize(data))
    .catch((err: FirestoreError) => {
      if (err.code === 'permission-denied') {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: docRef.path,
            operation: 'update',
            requestResourceData: data,
          })
        );
      } else {
        toast({ variant: "destructive", title: "Protocol Failed", description: `Persistence error: ${err.code}` });
      }
    });
}

export function deleteDocumentNonBlocking(docRef: DocumentReference) {
  deleteDoc(docRef)
    .catch((err: FirestoreError) => {
      if (err.code === 'permission-denied') {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: docRef.path,
            operation: 'delete',
          })
        );
      } else {
        toast({ variant: "destructive", title: "Protocol Failed", description: `Persistence error: ${err.code}` });
      }
    });
}
