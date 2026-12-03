import { describe, expect, it } from 'vitest';
import { friendNotices } from './friend-notifications';
import type { Friend, FriendsState } from './friends';
const person: Friend = {id:'friend',name:'Alex',status:'pending',incoming:true,hcp:null,day:null,completed:null};
const state = (...people: Friend[]): FriendsState => ({name:'Simon',code:'ABC123',people});
describe('friend notifications', () => {
  it('notifies an incoming request even without opening the friends page', () => {
    expect(friendNotices(null,state(person),new Set()).map(n=>n.kind)).toEqual(['incoming']);
  });
  it('notifies when a friend accepts an outgoing invitation', () => {
    expect(friendNotices(state({...person,incoming:false}),state({...person,status:'accepted',incoming:false}),new Set()).map(n=>n.kind)).toEqual(['accepted']);
  });
  it('does not notify for your own acceptance or existing friends', () => {
    expect(friendNotices(state(person),state({...person,status:'accepted'}),new Set())).toEqual([]);
    expect(friendNotices(null,state({...person,status:'accepted'}),new Set())).toEqual([]);
  });
  it('does not repeat an acknowledged incoming request', () => {
    expect(friendNotices(state(person),state(person),new Set(['incoming:friend']))).toEqual([]);
  });
});