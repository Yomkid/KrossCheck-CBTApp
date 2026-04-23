// app/crosscheck/finder/page.tsx
'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/system/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import JambOnlyFinder from '@/components/crosscheck/JambOnlyFinder'
import OlevelOnlyFinder from '@/components/crosscheck/OlevelOnlyFinder'
import ScoreBasedFinder from '@/components/crosscheck/ScoreBasedFinder'
import ConsistencyChecker from '@/components/crosscheck/ConsistencyChecker'

export default function CourseFinderPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Course Finder</h1>
        <p className="text-muted-foreground mt-2">
          Find courses that match your qualifications using different search methods
        </p>
      </div>

      <Tabs defaultValue="score" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="score">By Score</TabsTrigger>
          <TabsTrigger value="jamb">By JAMB Subjects</TabsTrigger>
          <TabsTrigger value="olevel">By O'Level</TabsTrigger>
          <TabsTrigger value="consistency">Check Consistency</TabsTrigger>
        </TabsList>

        <TabsContent value="score">
          <ScoreBasedFinder />
        </TabsContent>

        <TabsContent value="jamb">
          <JambOnlyFinder />
        </TabsContent>

        <TabsContent value="olevel">
          <OlevelOnlyFinder />
        </TabsContent>

        <TabsContent value="consistency">
          <ConsistencyChecker />
        </TabsContent>
      </Tabs>
    </div>
  )
}