<?php
// Notification settings by role.
return array (
  'customer' => 
  array (
    'notifications' => 
    array (
      'request_updates' => true,
      'course_updates' => true,
      'reminders' => true,
      'product_news' => false,
      'email' => true,
      'push' => false,
    ),
  ),
  'interpreter' => 
  array (
    'notifications' => 
    array (
      'new_requests' => true,
      'request_updates' => true,
      'reminders' => true,
      'product_news' => false,
      'email' => true,
      'push' => true,
    ),
  ),
  'teacher' => 
  array (
    'notifications' => 
    array (
      'new_enrollments' => true,
      'course_updates' => true,
      'reminders' => true,
      'product_news' => false,
      'email' => true,
      'push' => false,
    ),
  ),
  'service_provider' => 
  array (
    'notifications' => 
    array (
      'new_requests' => true,
      'request_updates' => true,
      'reminders' => true,
      'product_news' => false,
      'email' => true,
      'push' => false,
    ),
  ),
  'interpreter_teacher' => 
  array (
    'notifications' => 
    array (
      'new_requests' => true,
      'new_enrollments' => true,
      'request_updates' => true,
      'course_updates' => true,
      'reminders' => true,
      'product_news' => false,
      'email' => true,
      'push' => true,
    ),
  ),
  'admin' => 
  array (
    'notifications' => 
    array (
      'verification_queue' => true,
      'role_requests' => true,
      'course_reviews' => true,
      'product_news' => false,
      'email' => true,
    ),
  ),
);
