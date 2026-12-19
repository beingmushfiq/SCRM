<?php

namespace App\Http\Controllers\Api;

use App\Exports\ReportArrayExport;
use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(
        private ReportService $reportService
    ) {}

    public function summary(): JsonResponse
    {
        return response()->json(['success' => true, 'data' => $this->reportService->summary()]);
    }

    public function sales(Request $request): JsonResponse
    {
        $filters = $request->only(['date_from', 'date_to', 'status', 'assigned_agent']);
        return response()->json(['success' => true, 'data' => $this->reportService->sales($filters)]);
    }

    public function employees(Request $request): JsonResponse
    {
        $filters = $request->only(['role', 'date_from', 'date_to']);
        return response()->json(['success' => true, 'data' => $this->reportService->employees($filters)]);
    }

    public function orders(Request $request): JsonResponse
    {
        $filters = $request->only(['date_from', 'date_to', 'status', 'source', 'per_page']);
        return response()->json(['success' => true, 'data' => $this->reportService->orders($filters)]);
    }

    public function telesales(Request $request): JsonResponse
    {
        $filters = $request->only(['date_from', 'date_to']);
        return response()->json(['success' => true, 'data' => $this->reportService->telesales($filters)]);
    }

    public function export(Request $request): Response|StreamedResponse|BinaryFileResponse|JsonResponse
    {
        $request->validate([
            'type' => 'required|string|in:sales,employees,orders,telesales',
            'format' => 'sometimes|string|in:json,csv,xlsx,pdf',
        ]);

        $type = $request->string('type')->toString();
        $format = $request->string('format', 'json')->toString();
        $filters = $request->only(['date_from', 'date_to', 'status', 'source', 'role', 'assigned_agent']);

        $table = $this->reportService->exportTable($type, $filters);
        $filename = "{$type}-report-" . now()->format('Y-m-d');

        if ($format === 'csv') {
            return response()->streamDownload(function () use ($table) {
                $handle = fopen('php://output', 'w');
                fputcsv($handle, $table['headings']);
                foreach ($table['rows'] as $row) {
                    fputcsv($handle, $row);
                }
                fclose($handle);
            }, "{$filename}.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
        }

        if ($format === 'xlsx') {
            return Excel::download(
                new ReportArrayExport($table['headings'], $table['rows']),
                "{$filename}.xlsx"
            );
        }

        if ($format === 'pdf') {
            $pdf = Pdf::loadView('reports.table', $table);
            return $pdf->download("{$filename}.pdf");
        }

        return response()->json(['success' => true, 'data' => $table]);
    }
}
